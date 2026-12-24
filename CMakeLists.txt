cmake_minimum_required(VERSION 3.12)
project(ClinicalManagementSystem CXX)

set(CMAKE_CXX_STANDARD 14)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
if(NOT CMAKE_BUILD_TYPE AND NOT CMAKE_CONFIGURATION_TYPES)
    set(CMAKE_BUILD_TYPE Release)
endif()

add_executable(clinic
    main.cpp
    Appointments.cpp
    Console.cpp
    DoctorsFunctions.cpp
    Password.cpp
    PatientsFunctions.cpp
    Storage.cpp
    UserAuthenticationSystem.cpp)

if(NOT MSVC)
    target_compile_options(clinic PRIVATE -Wall -Wextra)
endif()

enable_testing()
find_package(Python3 COMPONENTS Interpreter)
if(Python3_FOUND)
    add_test(NAME clinic COMMAND Python3::Interpreter ${CMAKE_SOURCE_DIR}/tests/test_clinic.py $<TARGET_FILE:clinic>)
endif()
