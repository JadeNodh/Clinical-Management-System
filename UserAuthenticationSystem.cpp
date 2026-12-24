#include "UserAuthentication.h"
#include "Console.h"
#include "Password.h"
#include "Storage.h"
#include <algorithm>
#include <cctype>
#include <set>

using namespace std;

namespace
{
const size_t SHORTEST_PASSWORD = 8;

bool isValidUsername(const string& username)
{
    if (username.size() < 3 || username.size() > 20) {
        return false;
    }
    return all_of(username.begin(), username.end(), [](unsigned char ch) {
        return isalnum(ch) || ch == '_' || ch == '.' || ch == '-';
    });
}

string readNewUsername(const string& fileName)
{
    vector<Record> accounts = loadRecords(fileName);
    while (true) {
        string username = readLine("Choose a username: ");
        if (!isValidUsername(username)) {
            showError("Use 3 to 20 letters, numbers, dots, dashes or underscores.");
        } else if (findRecord(accounts, "Username", username) != nullptr) {
            showError("Username already exists. Please choose a different username.");
        } else {
            return username;
        }
    }
}

string readNewPassword()
{
    while (true) {
        string password = readPassword("Choose a password (at least 8 characters): ");
        if (password.size() < SHORTEST_PASSWORD) {
            showError("The password is too short.");
        } else if (readPassword("Enter the password again: ") != password) {
            showError("The passwords do not match.");
        } else {
            return password;
        }
    }
}

// The questions that doctors and patients both answer
Record readAccount(const string& fileName)
{
    Record account;
    account.set("Username", readNewUsername(fileName));
    account.set("Password", hashPassword(readNewPassword()));
    account.set("Full Name", readRequired("Enter your full name: "));
    account.set("Age", to_string(readNumber("Enter your age: ", 1, 120)));
    account.set("Gender", readNumber("Enter your gender (Male - 1 / Female - 2): ", 1, 2) == 1 ? "Male" : "Female");
    return account;
}

string readPhone()
{
    while (true) {
        string phone = readLine("Enter your phone number: ");
        if (isValidPhone(phone)) {
            return phone;
        }
        showError("Enter 7 to 15 digits, with an optional + in front.");
    }
}

string login(const string& fileName)
{
    string username = readLine("Enter the username: ");
    string password = readPassword("Enter the password: ");

    vector<Record> accounts = loadRecords(fileName);
    Record* account = findRecord(accounts, "Username", username);
    if (account == nullptr || !passwordMatches(password, account->get("Password"))) {
        return "";
    }
    return username;
}
}

void displayMenu()
{
    showTitle("User Account System");
    say("1. Register");
    say("2. Login");
    say("3. Exit");
    showLine();
}

bool isValidPhone(const string& phone)
{
    string digits = !phone.empty() && phone[0] == '+' ? phone.substr(1) : phone;
    return digits.size() >= 7 && digits.size() <= 15 &&
           all_of(digits.begin(), digits.end(), [](unsigned char ch) { return isdigit(ch) != 0; });
}

bool isValidBloodGroup(const string& bloodGroup)
{
    static const set<string> groups = {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"};
    return groups.count(bloodGroup) == 1;
}

void registerDoctor()
{
    clearScreen();
    showTitle("Doctor Registration");

    Record doctor = readAccount(DOCTORS_FILE);
    doctor.set("Phone", readPhone());
    addRecord(DOCTORS_FILE, doctor);
    showSuccess("Doctor account created successfully!");
}

void registerPatient()
{
    clearScreen();
    showTitle("Patient Registration");

    Record patient = readAccount(PATIENTS_FILE);
    string bloodGroup;
    while (!isValidBloodGroup(bloodGroup = readLine("Enter your blood group (such as A+ or O-): "))) {
        showError("Choose one of A+, A-, B+, B-, AB+, AB-, O+ or O-.");
    }
    patient.set("Blood Group", bloodGroup);
    patient.set("Phone", readPhone());
    addRecord(PATIENTS_FILE, patient);
    showSuccess("Patient account created successfully!");
}

string doctorLogin()
{
    return login(DOCTORS_FILE);
}

string patientLogin()
{
    return login(PATIENTS_FILE);
}
