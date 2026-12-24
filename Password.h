#ifndef PASSWORD_H
#define PASSWORD_H

#include <string>

// Turns a password into "iterations$salt$hash" using PBKDF2 with SHA-256.
// Every account gets its own random salt, so equal passwords look different.
std::string hashPassword(const std::string& password);
bool passwordMatches(const std::string& password, const std::string& stored);

#endif // PASSWORD_H
