#include "Console.h"
#include "DoctorsFunctions.h"
#include "PatientsFunctions.h"
#include "Storage.h"
#include "UserAuthentication.h"
#include <exception>
#include <string>

using namespace std;

void runDoctorMenu(const string& username)
{
    while (true) {
        clearScreen();
        doctorsMenu();
        int choice = readNumber("Enter your choice: ", 1, 8);
        clearScreen();
        switch (choice) {
            case 1: viewSchedule(username); break;
            case 2: acceptAppointments(username); break;
            case 3: viewCompletedAppointments(username); break;
            case 4: viewPendingAppointments(username); break;
            case 5: updatePatientRecords(username); break;
            case 6: accessPatientRecords(); break;
            case 7: markAppointmentComplete(username); break;
            case 8: return;
        }
        waitForEnter();
    }
}

void runPatientMenu(const string& username)
{
    while (true) {
        clearScreen();
        patientsMenu();
        int choice = readNumber("Enter your choice: ", 1, 6);
        clearScreen();
        switch (choice) {
            case 1: viewMedicalRecords(username); break;
            case 2: scheduleAppointments(username); break;
            case 3: cancelAppointments(username); break;
            case 4: updatePersonalInformation(username); break;
            case 5: displayAppointments(username); break;
            case 6: return;
        }
        waitForEnter();
    }
}

void runLogin()
{
    clearScreen();
    showTitle("Log-In");
    bool isDoctor = readNumber("Enter user type (Doctor - 1 / Patient - 2): ", 1, 2) == 1;
    string username = isDoctor ? doctorLogin() : patientLogin();
    if (username.empty()) {
        showError("Login failed. Please check your username and password.");
    } else if (isDoctor) {
        runDoctorMenu(username);
    } else {
        runPatientMenu(username);
    }
}

void runMainMenu()
{
    while (true) {
        displayMenu();
        switch (readNumber("Enter your choice: ", 1, 3)) {
            case 1:
                if (readNumber("Enter account type (Doctor - 1 / Patient - 2): ", 1, 2) == 1) {
                    registerDoctor();
                } else {
                    registerPatient();
                }
                break;
            case 2:
                runLogin();
                break;
            case 3:
                say("Exiting the program.");
                return;
        }
    }
}

int main(int argc, char* argv[])
{
    setupConsole();

    // The data folder can be given on the command line
    string folder = argc > 1 ? argv[1] : "data";
    if (!openDataFolder(folder)) {
        showError("Could not open the data folder: " + folder);
        return 1;
    }

    say("Welcome To Clinical Management System");
    try {
        runMainMenu();
    } catch (const InputClosed&) {
        say("Input closed. Exiting the program.");
    } catch (const exception& error) {
        showError(error.what());
        return 1;
    }
    return 0;
}
