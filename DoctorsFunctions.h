#ifndef DOCTORS_FUNCTIONS_H
#define DOCTORS_FUNCTIONS_H

#include <string>

void doctorsMenu();

// Doctors only see and change appointments made with them
void viewSchedule(const std::string& doctorUsername);
void acceptAppointments(const std::string& doctorUsername);
void viewCompletedAppointments(const std::string& doctorUsername);
void viewPendingAppointments(const std::string& doctorUsername);
void updatePatientRecords(const std::string& doctorUsername);
void accessPatientRecords();
void markAppointmentComplete(const std::string& doctorUsername);

#endif // DOCTORS_FUNCTIONS_H
