#ifndef STORAGE_H
#define STORAGE_H

#include <string>
#include <utility>
#include <vector>

// One block of "Key: Value" lines in a data file. A blank line ends the block.
struct Record
{
    std::vector<std::pair<std::string, std::string>> fields;

    std::string get(const std::string& key) const;   // "" when the key is missing
    void set(const std::string& key, const std::string& value);
};

// Data files, all kept in the same folder
extern const std::string DOCTORS_FILE;
extern const std::string PATIENTS_FILE;
extern const std::string APPOINTMENTS_FILE;
extern const std::string RECORDS_FILE;

// Chooses the folder and creates it if needed. Returns false if that fails.
bool openDataFolder(const std::string& folder);

// A file that does not exist yet is simply empty. The other failures throw
// runtime_error, so the program never reports a save that did not happen.
std::vector<Record> loadRecords(const std::string& fileName);
void saveRecords(const std::string& fileName, const std::vector<Record>& records);
void addRecord(const std::string& fileName, const Record& record);

// Returns the matching record, or nullptr. Points into the given vector.
Record* findRecord(std::vector<Record>& records, const std::string& key, const std::string& value);

#endif // STORAGE_H
