#include "Appointments.h"
#include "Console.h"
#include <algorithm>
#include <cctype>
#include <cstdlib>
#include <ctime>

using namespace std;

const string PENDING = "Pending";
const string ACCEPTED = "Accepted";
const string DECLINED = "Declined";
const string COMPLETED = "Completed";
const string CANCELLED = "Cancelled";

namespace
{
// True when text has the pattern's length and separators, with digits elsewhere
bool hasShape(const string& text, const string& pattern)
{
    if (text.size() != pattern.size()) {
        return false;
    }
    for (size_t i = 0; i < text.size(); ++i) {
        bool matches = pattern[i] == '0' ? isdigit(static_cast<unsigned char>(text[i])) != 0
                                         : text[i] == pattern[i];
        if (!matches) {
            return false;
        }
    }
    return true;
}

string currentTime(const char* format)
{
    time_t now = time(nullptr);
    char text[32];
    strftime(text, sizeof(text), format, localtime(&now));
    return text;
}

string whenOf(const Record& appointment)
{
    return appointment.get("Date") + " " + appointment.get("Time");
}
}

bool isValidDate(const string& date)
{
    if (!hasShape(date, "0000-00-00")) {
        return false;
    }
    int year = stoi(date.substr(0, 4));
    int month = stoi(date.substr(5, 2));
    int day = stoi(date.substr(8, 2));
    if (month < 1 || month > 12) {
        return false;
    }

    int daysInMonth[] = {31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31};
    bool leapYear = (year % 4 == 0 && year % 100 != 0) || year % 400 == 0;
    if (leapYear) {
        daysInMonth[1] = 29;
    }
    return day >= 1 && day <= daysInMonth[month - 1];
}

bool isValidTime(const string& time)
{
    return hasShape(time, "00:00") && stoi(time.substr(0, 2)) < 24 && stoi(time.substr(3, 2)) < 60;
}

bool isInFuture(const string& date, const string& time)
{
    // Year first, zero padded text sorts in date order
    return date + " " + time > currentTime("%Y-%m-%d %H:%M");
}

string today()
{
    return currentTime("%Y-%m-%d");
}

int nextAppointmentNumber(const vector<Record>& appointments)
{
    int highest = 0;
    for (const Record& appointment : appointments) {
        highest = max(highest, atoi(appointment.get("Appointment No").c_str()));
    }
    return highest + 1;
}

bool isSlotTaken(const vector<Record>& appointments, const string& doctorUsername,
                 const string& date, const string& time)
{
    for (const Record& appointment : appointments) {
        string status = appointment.get("Status");
        if (appointment.get("Doctor Username") == doctorUsername && appointment.get("Date") == date &&
            appointment.get("Time") == time && (status == PENDING || status == ACCEPTED)) {
            return true;
        }
    }
    return false;
}

vector<Record> appointmentsFor(const string& personKey, const string& username, const string& status)
{
    vector<Record> matches;
    for (const Record& appointment : loadRecords(APPOINTMENTS_FILE)) {
        if (appointment.get(personKey) == username &&
            (status.empty() || appointment.get("Status") == status)) {
            matches.push_back(appointment);
        }
    }
    stable_sort(matches.begin(), matches.end(),
                [](const Record& a, const Record& b) { return whenOf(a) < whenOf(b); });
    return matches;
}

void setAppointmentStatus(const string& number, const string& status)
{
    vector<Record> appointments = loadRecords(APPOINTMENTS_FILE);
    Record* appointment = findRecord(appointments, "Appointment No", number);
    if (appointment != nullptr) {
        appointment->set("Status", status);
        saveRecords(APPOINTMENTS_FILE, appointments);
    }
}

void showAppointment(const Record& appointment)
{
    showLine();
    for (const char* key : {"Appointment No", "Patient Name", "Doctor Name", "Date", "Time", "Status"}) {
        say(string(key) + ": " + appointment.get(key));
    }
}
