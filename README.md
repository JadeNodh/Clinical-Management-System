# Clinical Management System

A console program in C++ for a small clinic. Patients book appointments and read their medical records. Doctors manage their schedule and write reports.

I built the first version as coursework for the Programming Fundamentals module at Lanka Nippon Biztech Institute.

There is also a [website version](web/README.md) with the same rules, in the `web` folder.

![The website's booking page](web/docs/book.png)

## What it does

**Patients** can register, book an appointment with a doctor, cancel a pending one, see the status of each appointment, read their medical records and update their details.

**Doctors** can register, accept or decline requests, see their pending, accepted and completed appointments, mark appointments complete, and read or add to patient records.

The program checks dates, times, phone numbers and blood groups, and refuses to book a doctor twice at the same time.

## Run it

**Code::Blocks (Windows):** open `Clinical Management System.cbp`, then choose Build and run.

**CMake (Windows, Linux or macOS):**

```
cmake -S . -B build
cmake --build build
./build/clinic
```

Accounts and records are saved in a folder called `data`, which Git ignores. To use another folder, give its name: `./build/clinic my-clinic`.

### Try it with sample data

Copy the `sample-data` folder and name the copy `data`. Everyone in it is made up, and every password is `demo-clinic`.

| Account type | Usernames |
| --- | --- |
| Doctor | `dr.sample`, `dr.example` |
| Patient | `patient.one`, `patient.two` |

## How it is organised

| File | Purpose |
| --- | --- |
| `main.cpp` | Menus |
| `UserAuthenticationSystem.cpp` | Registration and login |
| `DoctorsFunctions.cpp`, `PatientsFunctions.cpp` | What each menu option does |
| `Appointments.cpp` | Date checks, double booking and appointment status |
| `Storage.cpp` | Reading and saving the text files |
| `Password.cpp` | Salted password hashing (PBKDF2 with SHA-256) |
| `Console.cpp` | Prompts, colours and hidden password entry |

## Tests

The tests start the real program, type into it and check what it saves. They need Python 3.

```
ctest --test-dir build --output-on-failure
```

## Limits

This is a learning project, so do not use it for real patients. Anyone can register as a doctor, every doctor can read every patient's records, the records are plain text files, and only one person should use a data folder at a time.
