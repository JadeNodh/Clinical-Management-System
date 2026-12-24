#include "Console.h"
#include <cctype>
#include <iostream>

#ifdef _WIN32
#include <conio.h>
#include <io.h>
#include <windows.h>
#ifndef ENABLE_VIRTUAL_TERMINAL_PROCESSING
#define ENABLE_VIRTUAL_TERMINAL_PROCESSING 0x0004
#endif
#else
#include <termios.h>
#include <unistd.h>
#endif

using namespace std;

namespace
{
const string INDENT = "\t\t\t\t\t";

bool inputIsKeyboard()
{
#ifdef _WIN32
    return _isatty(_fileno(stdin)) != 0;
#else
    return isatty(STDIN_FILENO) != 0;
#endif
}

bool outputIsScreen()
{
#ifdef _WIN32
    return _isatty(_fileno(stdout)) != 0;
#else
    return isatty(STDOUT_FILENO) != 0;
#endif
}

string trim(const string& text)
{
    const char* spaces = " \t\r\n";
    size_t first = text.find_first_not_of(spaces);
    if (first == string::npos) {
        return "";
    }
    return text.substr(first, text.find_last_not_of(spaces) - first + 1);
}

string nextLine()
{
    string line;
    if (!getline(cin, line)) {
        throw InputClosed();
    }
    if (!line.empty() && line.back() == '\r') {
        line.pop_back();
    }
    return line;
}

void showInColour(const string& text, const string& colour)
{
    if (outputIsScreen()) {
        cout << "\n" << INDENT << "\033[" << colour << "m" << text << "\033[0m" << endl;
    } else {
        say(text);
    }
}
}

void setupConsole()
{
#ifdef _WIN32
    // Older Windows consoles print colour codes as text unless this is on
    HANDLE screen = GetStdHandle(STD_OUTPUT_HANDLE);
    DWORD mode = 0;
    if (GetConsoleMode(screen, &mode)) {
        SetConsoleMode(screen, mode | ENABLE_VIRTUAL_TERMINAL_PROCESSING);
    }
#endif
}

void clearScreen()
{
    if (outputIsScreen()) {
        cout << "\033[2J\033[H" << flush;
    }
}

void showLine()
{
    cout << "\n" << string(120, '_') << endl;
}

void showTitle(const string& title)
{
    cout << "\n\n\t" << INDENT << title << endl;
    showLine();
}

void say(const string& text)
{
    cout << "\n" << INDENT << text << endl;
}

void showSuccess(const string& text)
{
    showInColour(text, "1;32");
}

void showError(const string& text)
{
    showInColour(text, "1;31");
}

void waitForEnter()
{
    readLine("Press Enter to continue...");
}

string readLine(const string& prompt)
{
    cout << "\n" << INDENT << prompt << flush;
    return trim(nextLine());
}

string readRequired(const string& prompt)
{
    while (true) {
        string answer = readLine(prompt);
        if (!answer.empty()) {
            return answer;
        }
        showError("This cannot be empty.");
    }
}

string readPassword(const string& prompt)
{
    cout << "\n" << INDENT << prompt << flush;

    // When input comes from a file or a test there is nothing to hide
    if (!inputIsKeyboard()) {
        return nextLine();
    }

#ifdef _WIN32
    string password;
    int key;
    while ((key = _getch()) != 13) {      // Enter
        if (key == 3 || key == 26) {      // Ctrl+C or Ctrl+Z
            throw InputClosed();
        }
        if (key == 0 || key == 224) {     // Arrow and function keys send two codes
            _getch();
        } else if (key == 8) {            // Backspace
            if (!password.empty()) {
                password.pop_back();
                cout << "\b \b" << flush;
            }
        } else {
            password.push_back(static_cast<char>(key));
            cout << '*' << flush;
        }
    }
    cout << endl;
    return password;
#else
    termios normal;
    tcgetattr(STDIN_FILENO, &normal);
    termios hidden = normal;
    hidden.c_lflag &= ~static_cast<tcflag_t>(ECHO);
    tcsetattr(STDIN_FILENO, TCSANOW, &hidden);

    string password;
    bool gotLine = static_cast<bool>(getline(cin, password));

    tcsetattr(STDIN_FILENO, TCSANOW, &normal);
    cout << endl;
    if (!gotLine) {
        throw InputClosed();
    }
    return password;
#endif
}

int readNumber(const string& prompt, int lowest, int highest)
{
    while (true) {
        string answer = readLine(prompt);
        bool allDigits = !answer.empty() && answer.size() <= 6;
        for (unsigned char ch : answer) {
            allDigits = allDigits && isdigit(ch);
        }
        if (allDigits) {
            int number = stoi(answer);
            if (number >= lowest && number <= highest) {
                return number;
            }
        }
        showError("Please enter a number from " + to_string(lowest) + " to " + to_string(highest) + ".");
    }
}

bool readYesNo(const string& prompt)
{
    while (true) {
        string answer = readLine(prompt + " (y/n): ");
        for (char& ch : answer) {
            ch = static_cast<char>(tolower(static_cast<unsigned char>(ch)));
        }
        if (answer == "y" || answer == "yes") {
            return true;
        }
        if (answer == "n" || answer == "no") {
            return false;
        }
        showError("Please answer y or n.");
    }
}
