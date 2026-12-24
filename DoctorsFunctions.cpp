#include "DoctorsFunctions.h"
#include "Appointments.h"
#include "Console.h"
#include "PatientsFunctions.h"
#include "Storage.h"

using namespace std;

namespace
{
void showAppointments(const string& doctorUsername, const string& status, const string& emptyMessage)
{
    vector<Record> appointments = appointmentsFor("Doctor Username", doctorUsername, status);
    if (appointments.empty()) {
        say(emptyMessage);
    }
    for (const Record& appointment : appointments) {
        showAppointment(appointment);
    }
}

// Lists the patients and returns the chosen one. Empty when nobody is chosen.
Record choosePatient()
{
    vector<Record> patients = loadRecords(PATIENTS_FILE);
    if (patients.empty()) {
        say("No registered patients found.");
        return Record();
    }

    say("Registered Patients:");
    for (size_t i = 0; i < patients.size(); ++i) {
        say(to_string(i + 1) + ". " + patients[i].get("Full Name") + " (" + patients[i].get("Username") + ")");
    }
    int choice = readNumber("Enter the number of the patient (or 0 to go back): ", 0,
                            static_cast<int>(patients.size()));
    return choice == 0 ? Record() : patients[choice - 1];
}
}

void doctorsMenu()
{
    showTitle("Doctors Menu");
    say("1. View Schedule (accepted appointments)");
    say("2. Accept or Decline Appointments");
    say("3. View Completed Appointments");
    say("4. View Pending Appointments");
    say("5. Update Patient Records");
    say("6. Access Patient Records");
    say("7. Mark Appointments Complete");
    say("8. Go Back to Main Menu");
}

void viewSchedule(const string& doctorUsername)
{
    showAppointments(doctorUsername, ACCEPTED, "No accepted appointments.");
}

void viewCompletedAppointments(const string& doctorUsername)
{
    showAppointments(doctorUsername, COMPLETED, "No completed appointments.");
}

void viewPendingAppointments(const string& doctorUsername)
{
    showAppointments(doctorUsername, PENDING, "No pending appointments.");
}

void acceptAppointments(const string& doctorUsername)
{
    vector<Record> appointments = appointmentsFor("Doctor Username", doctorUsername, PENDING);
    if (appointments.empty()) {
        say("No pending appointments.");
        return;
    }

    for (const Record& appointment : appointments) {
        showAppointment(appointment);
        int choice = readNumber("Accept - 1 / Decline - 2 / Decide later - 3: ", 1, 3);
        if (choice == 1) {
            setAppointmentStatus(appointment.get("Appointment No"), ACCEPTED);
            showSuccess("Appointment accepted.");
        } else if (choice == 2) {
            setAppointmentStatus(appointment.get("Appointment No"), DECLINED);
            showSuccess("Appointment declined.");
        } else {
            say("The appointment is still pending.");
        }
    }
}

void markAppointmentComplete(const string& doctorUsername)
{
    vector<Record> appointments = appointmentsFor("Doctor Username", doctorUsername, ACCEPTED);
    if (appointments.empty()) {
        say("No accepted appointments.");
        return;
    }

    for (const Record& appointment : appointments) {
        showAppointment(appointment);
        if (readYesNo("Do you want to mark this appointment as complete?")) {
            setAppointmentStatus(appointment.get("Appointment No"), COMPLETED);
            showSuccess("Appointment marked as complete.");
        }
    }
}

void updatePatientRecords(const string& doctorUsername)
{
    Record patient = choosePatient();
    if (patient.fields.empty()) {
        return;
    }

    vector<Record> doctors = loadRecords(DOCTORS_FILE);
    Record* doctor = findRecord(doctors, "Username", doctorUsername);

    say("New report for " + patient.get("Full Name"));
    Record report;
    report.set("Username", patient.get("Username"));
    report.set("Date", today());
    report.set("Doctor Name", doctor == nullptr ? doctorUsername : doctor->get("Full Name"));
    report.set("Diagnosis Report", readRequired("Diagnosis: "));
    report.set("Medications Report", readRequired("Medications: "));
    report.set("Recommendations Report", readRequired("Recommendations: "));
    addRecord(RECORDS_FILE, report);
    showSuccess("Patient records updated successfully.");
}

void accessPatientRecords()
{
    Record patient = choosePatient();
    if (!patient.fields.empty()) {
        viewMedicalRecords(patient.get("Username"));
    }
}
