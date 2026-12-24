"""Runs the real program, types into it and checks its data files.

Usage: python tests/test_clinic.py path/to/clinic
"""
import hashlib
import pathlib
import subprocess
import sys
import tempfile
import unittest

PROGRAM = ""
PASSWORD = "correct horse"
BACK = [""]  # Enter, to return to the menu


def doctor(username, name="Dr. Test"):
    return ["1", "1", username, PASSWORD, PASSWORD, name, "45", "2", "0110000000"]


def patient(username, name="Test Patient"):
    return ["1", "2", username, PASSWORD, PASSWORD, name, "30", "1", "O+", "+94110000001"]


def as_doctor(username, *steps):
    return ["2", "1", username, PASSWORD] + [s for step in steps for s in step + BACK] + ["8"]


def as_patient(username, *steps):
    return ["2", "2", username, PASSWORD] + [s for step in steps for s in step + BACK] + ["6"]


def book(date, time="10:00", doctor_number="1"):
    return ["2", doctor_number, date, time]


class ClinicTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.data = pathlib.Path(folder.name) / "data"

    def run_program(self, *parts, finish=True):
        lines = [line for part in parts for line in part] + (["3"] if finish else [])
        result = subprocess.run([PROGRAM, str(self.data)], input="\n".join(lines) + "\n",
                                capture_output=True, text=True, timeout=30)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        # Leftover or missing answers mean the test and the menus disagree
        self.assertEqual("Exiting the program." in result.stdout and
                         "Input closed" not in result.stdout, finish, result.stdout)
        return result.stdout

    def records(self, name):
        text = (self.data / name).read_text()
        return [dict(line.split(": ", 1) for line in block.splitlines())
                for block in text.strip().split("\n\n") if block]

    def statuses(self):
        return {a["Patient Username"]: a["Status"] for a in self.records("appointments.txt")}

    def two_bookings(self):
        """ann is booked with doctor one, ben with doctor two."""
        self.run_program(doctor("one", "Dr. One"), doctor("two", "Dr. Two"), patient("ann", "Ann"), patient("ben", "Ben"),
                         as_patient("ann", book("2099-01-01")),
                         as_patient("ben", book("2099-01-02", doctor_number="2")))

    # Accounts

    def test_accounts_survive_a_restart(self):
        self.run_program(doctor("one"), patient("ann"))
        self.assertIn("Doctors Menu", self.run_program(as_doctor("one")))
        self.assertIn("Patients Menu", self.run_program(as_patient("ann")))

    def test_phone_keeps_its_leading_zero(self):
        self.run_program(doctor("one"))
        self.assertEqual(self.records("doctors.txt")[0]["Phone"], "0110000000")

    def test_duplicate_username_is_refused_after_a_restart(self):
        self.run_program(patient("ann"))
        second = patient("ann")
        second[2:3] = ["ann", "ann", "ann2"]
        self.assertEqual(self.run_program(second).count("already exists"), 2)
        self.assertEqual([p["Username"] for p in self.records("patients.txt")], ["ann", "ann2"])

    def test_wrong_password_and_unknown_user_are_refused(self):
        self.run_program(patient("ann"))
        output = self.run_program(["2", "2", "ann", "wrong"], ["2", "2", "nobody", PASSWORD], ["2", "1", "ann", PASSWORD])
        self.assertEqual(output.count("Login failed"), 3)
        self.assertNotIn("Patients Menu", output)

    def test_passwords_are_salted_pbkdf2(self):
        self.run_program(patient("ann"), patient("ben"))
        stored = [p["Password"] for p in self.records("patients.txt")]
        self.assertNotEqual(stored[0], stored[1])
        for value in stored:
            rounds, salt, digest = value.split("$")
            expected = hashlib.pbkdf2_hmac("sha256", PASSWORD.encode(), bytes.fromhex(salt), int(rounds))
            self.assertEqual(digest, expected.hex())

    def test_long_password_works(self):
        long_password = "x" * 100  # longer than one SHA-256 block
        account = patient("ann")
        account[3:5] = [long_password] * 2
        self.assertIn("Patients Menu", self.run_program(account, ["2", "2", "ann", long_password, "6"]))

    def test_bad_registration_answers_are_asked_again(self):
        self.run_program(["1", "2", "a", "has space", "ann", "short", PASSWORD, "different", PASSWORD, PASSWORD,
                          "", "Ann", "abc", "0", "999", "30", "3", "2", "Z+", "AB-", "phone", "123", "0110000002"])
        saved = self.records("patients.txt")[0]
        self.assertEqual((saved["Full Name"], saved["Age"], saved["Gender"], saved["Blood Group"], saved["Phone"]),
                         ("Ann", "30", "Female", "AB-", "0110000002"))

    # Appointments

    def test_doctor_only_sees_and_accepts_their_own(self):
        self.two_bookings()
        output = self.run_program(as_doctor("one", ["4"], ["2", "1"], ["1"]))
        self.assertNotIn("Ben", output)
        self.assertEqual(self.statuses(), {"ann": "Accepted", "ben": "Pending"})

    def test_patient_sees_accepted_appointment(self):
        self.two_bookings()
        self.run_program(as_doctor("one", ["2", "1"]))
        output = self.run_program(as_patient("ann", ["5"]))
        self.assertIn("Status: Accepted", output)
        self.assertNotIn("Ben", output)

    def test_decline_and_decide_later_do_not_lose_appointments(self):
        self.two_bookings()
        self.run_program(as_doctor("one", ["2", "3"]))
        self.assertEqual(self.statuses(), {"ann": "Pending", "ben": "Pending"})
        self.run_program(as_doctor("one", ["2", "2"]))
        self.assertEqual(self.statuses(), {"ann": "Declined", "ben": "Pending"})

    def test_mark_complete(self):
        self.two_bookings()
        self.run_program(as_doctor("one", ["2", "1"], ["7", "n"]))
        self.assertEqual(self.statuses(), {"ann": "Accepted", "ben": "Pending"})
        output = self.run_program(as_doctor("one", ["7", "y"], ["3"]))
        self.assertIn("Status: Completed", output)
        self.assertEqual(self.statuses(), {"ann": "Completed", "ben": "Pending"})

    def test_cancel_only_touches_the_chosen_appointment(self):
        self.two_bookings()
        self.run_program(as_patient("ann", ["3", "1", "n"], ["3", "0"]))
        self.assertEqual(self.statuses(), {"ann": "Pending", "ben": "Pending"})
        self.run_program(as_patient("ann", ["3", "1", "y"]))
        self.assertEqual(self.statuses(), {"ann": "Cancelled", "ben": "Pending"})

    def test_double_booking_is_refused_until_cancelled(self):
        self.two_bookings()
        output = self.run_program(as_patient("ben", ["2", "1", "2099-01-01", "10:00", "2099-01-01", "11:00"]))
        self.assertIn("already has an appointment", output)
        self.run_program(as_patient("ann", ["3", "1", "y"]))
        self.assertNotIn("already has", self.run_program(as_patient("ben", book("2099-01-01"))))
        numbers = [a["Appointment No"] for a in self.records("appointments.txt")]
        self.assertEqual(numbers, ["1", "2", "3", "4"])

    def test_impossible_dates_and_times_are_refused(self):
        self.run_program(doctor("one"), patient("ann"))
        bad_dates = ["2099-02-29", "2099-04-31", "2099-13-01", "2099-00-10", "20a9-01-01", "tomorrow"]
        bad_times = ["24:00", "12:60", "9:00", "ab:cd"]
        output = self.run_program(as_patient(
            "ann", ["2", "1", *bad_dates, "2020-02-29", *bad_times, "09:00", "2096-02-29", "09:00"]))
        self.assertEqual(output.count("enter a real date"), len(bad_dates))
        self.assertEqual(output.count("enter a time from"), len(bad_times))
        self.assertEqual(output.count("already passed"), 1)
        self.assertEqual(self.records("appointments.txt")[0]["Date"], "2096-02-29")

    # Records and details

    def test_doctor_writes_and_both_read_medical_records(self):
        self.run_program(doctor("one", "Dr. One"), patient("ann"), patient("ben"))
        output = self.run_program(as_doctor("one", ["5", "1", "First: note", "Rest", "Sleep"],
                                            ["5", "1", "Second", "None", "Walk"], ["6", "1"]))
        self.assertIn("Diagnosis: First: note", output)
        self.assertIn("Diagnosis: Second", output)
        self.assertIn("Diagnosis: Second", self.run_program(as_patient("ann", ["1"])))
        self.assertIn("No medical records", self.run_program(as_patient("ben", ["1"])))

    def test_update_details_keeps_other_patients(self):
        self.run_program(patient("ann", "Ann"), patient("ben", "Ben"))
        before = self.records("patients.txt")
        self.run_program(as_patient("ann", ["4", "Anne", "x", "31", "", "", "0119999999"]))
        after = self.records("patients.txt")
        self.assertEqual(after[1], before[1])
        self.assertEqual(after[0], {**before[0], "Full Name": "Anne", "Age": "31", "Phone": "0119999999"})

    # Running

    def test_empty_clinic(self):
        self.run_program(doctor("one"), as_doctor("one", ["1"], ["2"], ["3"], ["4"], ["5"], ["6"], ["7"]))
        self.run_program(patient("ann"), as_patient("ann", ["1"], ["3"], ["5"]))

    def test_no_doctors_yet(self):
        self.assertIn("No doctors", self.run_program(patient("ann"), as_patient("ann", ["2"])))

    def test_stops_when_input_ends(self):
        self.assertIn("Input closed", self.run_program(["9", "abc", ""], finish=False))


if __name__ == "__main__":
    PROGRAM = str(pathlib.Path(sys.argv.pop(1)).resolve())
    unittest.main()
