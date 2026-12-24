#ifndef PATIENTS_FUNCTIONS_H
#define PATIENTS_FUNCTIONS_H

#include <string>

void patientsMenu();
void viewMedicalRecords(const std::string& patientUsername);
void scheduleAppointments(const std::string& patientUsername);
void cancelAppointments(const std::string& patientUsername);
void updatePersonalInformation(const std::string& patientUsername);
void displayAppointments(const std::string& patientUsername);

#endif // PATIENTS_FUNCTIONS_H
