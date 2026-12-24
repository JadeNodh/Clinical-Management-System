#ifndef USER_AUTHENTICATION_H
#define USER_AUTHENTICATION_H

#include <string>

void displayMenu();
void registerDoctor();
void registerPatient();

// Both return the username, or "" when the login fails
std::string doctorLogin();
std::string patientLogin();

// Also used when a patient updates their details
bool isValidPhone(const std::string& phone);
bool isValidBloodGroup(const std::string& bloodGroup);

#endif // USER_AUTHENTICATION_H
