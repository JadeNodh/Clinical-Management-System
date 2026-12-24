#ifndef APPOINTMENTS_H
#define APPOINTMENTS_H

#include <string>
#include <vector>
#include "Storage.h"

// An appointment moves between these by changing its Status. It is never
// copied from file to file, so it cannot be lost or duplicated on the way.
extern const std::string PENDING;
extern const std::string ACCEPTED;
extern const std::string DECLINED;
extern const std::string COMPLETED;
extern const std::string CANCELLED;

bool isValidDate(const std::string& date);   // YYYY-MM-DD, a day that exists
bool isValidTime(const std::string& time);   // HH:MM, 00:00 to 23:59
bool isInFuture(const std::string& date, const std::string& time);
std::string today();

int nextAppointmentNumber(const std::vector<Record>& appointments);
bool isSlotTaken(const std::vector<Record>& appointments, const std::string& doctorUsername,
                 const std::string& date, const std::string& time);

// Appointments where personKey ("Doctor Username" or "Patient Username") is
// username, earliest first. An empty status means any status.
std::vector<Record> appointmentsFor(const std::string& personKey, const std::string& username,
                                    const std::string& status);
void setAppointmentStatus(const std::string& number, const std::string& status);
void showAppointment(const Record& appointment);

#endif // APPOINTMENTS_H
