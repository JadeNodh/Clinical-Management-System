#ifndef CONSOLE_H
#define CONSOLE_H

#include <string>

// Thrown when there is no more input (Ctrl+D, Ctrl+Z or a closed window).
struct InputClosed {};

void setupConsole();
void clearScreen();
void showTitle(const std::string& title);
void showLine();
void say(const std::string& text);
void showSuccess(const std::string& text);
void showError(const std::string& text);
void waitForEnter();

// All input is read one whole line at a time, so a leftover newline
// can never be taken as the answer to the next question.
std::string readLine(const std::string& prompt);
std::string readRequired(const std::string& prompt);
std::string readPassword(const std::string& prompt);
int readNumber(const std::string& prompt, int lowest, int highest);
bool readYesNo(const std::string& prompt);

#endif // CONSOLE_H
