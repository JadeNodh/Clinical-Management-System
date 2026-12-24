#include "PatientsFunctions.h"
#include "Appointments.h"
#include "Console.h"
#include "Storage.h"
#include "UserAuthentication.h"

using namespace std;

namespace
{
bool isValidAge(const string& age)
{
    if (age.empty() || age.size() > 3 || age.find_first_not_of("0123456789") != string::npos) {
        return false;
    }
    return stoi(age) >= 1 && stoi(age) <= 120;
}

bool isValidGender(const string& gender)
{
    return gender == "Male" || gender == "Female";
}

// Asks for a new value and keeps the current one when the answer is empty
void updateField(Record& record, const string& key, bool (*isValid)(const string&), const string& help)
{
    while (true) {
        string answer = readLine(key + " [" + record.get(key) + "]: ");
        if (answer.empty()) {
            return;
        }
        if (isValid == nullptr || isValid(answer)) {
            record.set(key, answer);
            return;
        }
        showError(help);
    }
}
}

void patientsMenu()
{
    showTitle("Patients Menu");
    say("1. View Medical Records");
    say("2. Schedule Appointments");
    say("3. Cancel Appointments");
    say("4. Update Personal Information");
    say("5. Display Appointments");
    say("6. Go Back to Main Menu");
}

void viewMedicalRecords(const string& patientUsername)
{
    bool found = false;
    for (const Record& report : loadRecords(RECORDS_FILE)) {
        if (report.get("Username") == patientUsername) {
            found = true;
            showLine();
            say("Date: " + report.get("Date"));
            say("Doctor: " + report.get("Doctor Name"));
            say("Diagnosis: " + report.get("Diagnosis Report"));
            say("Medications: " + report.get("Medications Report"));
            say("Recommendations: " + report.get("Recommendations Report"));
        }
    }
    if (!found) {
        say("No medical records found.");
    }
}

void scheduleAppointments(const string& patientUsername)
{
    vector<Record> doctors = loadRecords(DOCTORS_FILE);
    if (doctors.empty()) {
        say("No doctors are registered yet.");
        return;
    }

    say("Available Doctors:");
    for (size_t i = 0; i < doctors.size(); ++i) {
        say(to_string(i + 1) + ". " + doctors[i].get("Full Name"));
    }
    int choice = readNumber("Select a doctor by number (or 0 to go back): ", 0, static_cast<int>(doctors.size()));
    if (choice == 0) {
        return;
    }
    const Record& doctor = doctors[choice - 1];

    vector<Record> appointments = loadRecords(APPOINTMENTS_FILE);
    string date, time;
    while (true) {
        while (!isValidDate(date = readLine("Enter the appointment date (YYYY-MM-DD): "))) {
            showError("Please enter a real date in the format YYYY-MM-DD.");
        }
        while (!isValidTime(time = readLine("Enter the appointment time (HH:MM): "))) {
            showError("Please enter a time from 00:00 to 23:59.");
        }
        if (!isInFuture(date, time)) {
            showError("That time has already passed.");
        } else if (isSlotTaken(appointments, doctor.get("Username"), date, time)) {
            showError("The doctor already has an appointment at that time.");
        } else {
            break;
        }
    }

    vector<Record> patients = loadRecords(PATIENTS_FILE);
    Record* patient = findRecord(patients, "Username", patientUsername);

    Record appointment;
    appointment.set("Appointment No", to_string(nextAppointmentNumber(appointments)));
    appointment.set("Patient Username", patientUsername);
    appointment.set("Patient Name", patient == nullptr ? patientUsername : patient->get("Full Name"));
    appointment.set("Doctor Username", doctor.get("Username"));
    appointment.set("Doctor Name", doctor.get("Full Name"));
    appointment.set("Date", date);
    appointment.set("Time", time);
    appointment.set("Status", PENDING);
    addRecord(APPOINTMENTS_FILE, appointment);
    showSuccess("Appointment requested with " + doctor.get("Full Name") + ".");
}

void cancelAppointments(const string& patientUsername)
{
    vector<Record> appointments = appointmentsFor("Patient Username", patientUsername, PENDING);
    if (appointments.empty()) {
        say("You have no pending appointments.");
        return;
    }

    say("Your Pending Appointments:");
    for (size_t i = 0; i < appointments.size(); ++i) {
        const Record& appointment = appointments[i];
        say(to_string(i + 1) + ". " + appointment.get("Doctor Name") + ", " + appointment.get("Date") +
            " at " + appointment.get("Time"));
    }
    int choice = readNumber("Enter the number to cancel (or 0 to cancel nothing): ", 0,
                            static_cast<int>(appointments.size()));
    if (choice != 0 && readYesNo("Are you sure you want to cancel this appointment?")) {
        setAppointmentStatus(appointments[choice - 1].get("Appointment No"), CANCELLED);
        showSuccess("The appointment has been cancelled.");
    } else {
        say("No appointments were cancelled.");
    }
}

void updatePersonalInformation(const string& patientUsername)
{
    vector<Record> patients = loadRecords(PATIENTS_FILE);
    Record* patient = findRecord(patients, "Username", patientUsername);
    if (patient == nullptr) {
        showError("Your details could not be found.");
        return;
    }

    say("Press Enter to keep the value in brackets.");
    updateField(*patient, "Full Name", nullptr, "");
    updateField(*patient, "Age", isValidAge, "Please enter an age from 1 to 120.");
    updateField(*patient, "Gender", isValidGender, "Please enter Male or Female.");
    updateField(*patient, "Blood Group", isValidBloodGroup, "Choose one of A+, A-, B+, B-, AB+, AB-, O+ or O-.");
    updateField(*patient, "Phone", isValidPhone, "Enter 7 to 15 digits, with an optional + in front.");
    saveRecords(PATIENTS_FILE, patients);
    showSuccess("Personal information updated successfully.");
}

void displayAppointments(const string& patientUsername)
{
    vector<Record> appointments = appointmentsFor("Patient Username", patientUsername, "");
    if (appointments.empty()) {
        say("You have no appointments.");
    }
    for (const Record& appointment : appointments) {
        showAppointment(appointment);
    }
}
