#include "Storage.h"
#include <cerrno>
#include <cstdio>
#include <fstream>
#include <stdexcept>
#include <sys/stat.h>

#ifdef _WIN32
#include <direct.h>
#include <windows.h>
#endif

using namespace std;

const string DOCTORS_FILE = "doctors.txt";
const string PATIENTS_FILE = "patients.txt";
const string APPOINTMENTS_FILE = "appointments.txt";
const string RECORDS_FILE = "medical_records.txt";

namespace
{
string dataFolder = "data";

string pathOf(const string& fileName)
{
    return dataFolder + "/" + fileName;
}

// Swaps the finished new file into place in a single step
bool replaceFile(const string& from, const string& to)
{
#ifdef _WIN32
    return MoveFileExA(from.c_str(), to.c_str(), MOVEFILE_REPLACE_EXISTING) != 0;
#else
    return rename(from.c_str(), to.c_str()) == 0;
#endif
}
}

string Record::get(const string& key) const
{
    for (const auto& field : fields) {
        if (field.first == key) {
            return field.second;
        }
    }
    return "";
}

void Record::set(const string& key, const string& value)
{
    for (auto& field : fields) {
        if (field.first == key) {
            field.second = value;
            return;
        }
    }
    fields.push_back(make_pair(key, value));
}

bool openDataFolder(const string& folder)
{
    dataFolder = folder;
#ifdef _WIN32
    int result = _mkdir(folder.c_str());
#else
    int result = mkdir(folder.c_str(), 0700);
#endif
    if (result != 0 && errno != EEXIST) {
        return false;
    }
    struct stat info;
    return stat(folder.c_str(), &info) == 0 && (info.st_mode & S_IFDIR) != 0;
}

vector<Record> loadRecords(const string& fileName)
{
    vector<Record> records;
    ifstream file(pathOf(fileName));
    if (!file.is_open()) {
        struct stat info;
        if (stat(pathOf(fileName).c_str(), &info) == 0) {
            throw runtime_error("Could not open " + pathOf(fileName));
        }
        return records;
    }

    Record current;
    string line;
    while (getline(file, line)) {
        if (!line.empty() && line.back() == '\r') {
            line.pop_back();
        }
        size_t colon = line.find(':');
        if (line.empty()) {
            if (!current.fields.empty()) {
                records.push_back(current);
                current = Record();
            }
        } else if (colon != string::npos) {
            size_t start = line.find_first_not_of(' ', colon + 1);
            current.set(line.substr(0, colon), start == string::npos ? "" : line.substr(start));
        }
    }
    if (!current.fields.empty()) {
        records.push_back(current);
    }
    if (file.bad()) {
        throw runtime_error("Could not read " + pathOf(fileName));
    }
    return records;
}

void saveRecords(const string& fileName, const vector<Record>& records)
{
    // Write a new file first, so a failure half way leaves the old one intact
    string path = pathOf(fileName);
    string newPath = path + ".new";

    ofstream file(newPath);
    for (const Record& record : records) {
        for (const auto& field : record.fields) {
            file << field.first << ": " << field.second << "\n";
        }
        file << "\n";
    }
    file.close();

    if (!file || !replaceFile(newPath, path)) {
        remove(newPath.c_str());
        throw runtime_error("Could not save " + path);
    }
}

void addRecord(const string& fileName, const Record& record)
{
    vector<Record> records = loadRecords(fileName);
    records.push_back(record);
    saveRecords(fileName, records);
}

Record* findRecord(vector<Record>& records, const string& key, const string& value)
{
    for (Record& record : records) {
        if (record.get(key) == value) {
            return &record;
        }
    }
    return nullptr;
}
