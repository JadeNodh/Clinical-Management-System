#ifdef _WIN32
#define _CRT_RAND_S   // makes stdlib.h provide rand_s
#endif
#include <stdlib.h>
#include "Password.h"
#include <cstdint>
#include <random>
#include <stdexcept>
#include <vector>

using namespace std;

namespace
{
typedef vector<uint8_t> Bytes;

const int ITERATIONS = 100000;
const size_t SALT_SIZE = 16;
const size_t BLOCK_SIZE = 64;

const uint32_t K[64] = {
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2};

uint32_t rotateRight(uint32_t value, int bits)
{
    return (value >> bits) | (value << (32 - bits));
}

// SHA-256 as described in FIPS 180-4
struct State
{
    uint32_t word[8] = {0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
                        0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19};
};

// Mixes one 64 byte block into the state
void addBlock(State& state, const uint8_t* block)
{
    uint32_t w[64];
    for (int i = 0; i < 16; ++i) {
        const uint8_t* p = block + i * 4;
        w[i] = (uint32_t(p[0]) << 24) | (uint32_t(p[1]) << 16) | (uint32_t(p[2]) << 8) | p[3];
    }
    for (int i = 16; i < 64; ++i) {
        uint32_t s0 = rotateRight(w[i - 15], 7) ^ rotateRight(w[i - 15], 18) ^ (w[i - 15] >> 3);
        uint32_t s1 = rotateRight(w[i - 2], 17) ^ rotateRight(w[i - 2], 19) ^ (w[i - 2] >> 10);
        w[i] = w[i - 16] + s0 + w[i - 7] + s1;
    }

    uint32_t* v = state.word;
    uint32_t a = v[0], b = v[1], c = v[2], d = v[3], e = v[4], f = v[5], g = v[6], h = v[7];
    for (int i = 0; i < 64; ++i) {
        uint32_t s1 = rotateRight(e, 6) ^ rotateRight(e, 11) ^ rotateRight(e, 25);
        uint32_t t1 = h + s1 + ((e & f) ^ (~e & g)) + K[i] + w[i];
        uint32_t s0 = rotateRight(a, 2) ^ rotateRight(a, 13) ^ rotateRight(a, 22);
        uint32_t t2 = s0 + ((a & b) ^ (a & c) ^ (b & c));
        h = g; g = f; f = e; e = d + t1;
        d = c; c = b; b = a; a = t1 + t2;
    }
    v[0] += a; v[1] += b; v[2] += c; v[3] += d;
    v[4] += e; v[5] += f; v[6] += g; v[7] += h;
}

// Hashes the data and pads it. alreadyHashed is the size of any blocks that
// went into the state before this.
Bytes finish(State state, Bytes data, size_t alreadyHashed)
{
    uint64_t bitLength = static_cast<uint64_t>(alreadyHashed + data.size()) * 8;
    data.push_back(0x80);
    while (data.size() % BLOCK_SIZE != 56) {
        data.push_back(0);
    }
    for (int shift = 56; shift >= 0; shift -= 8) {
        data.push_back(static_cast<uint8_t>(bitLength >> shift));
    }
    for (size_t start = 0; start < data.size(); start += BLOCK_SIZE) {
        addBlock(state, &data[start]);
    }

    Bytes result;
    result.reserve(96);
    for (uint32_t word : state.word) {
        for (int shift = 24; shift >= 0; shift -= 8) {
            result.push_back(static_cast<uint8_t>(word >> shift));
        }
    }
    return result;
}

// HMAC (RFC 2104). The key is mixed in once and reused for every message.
class Hmac
{
public:
    explicit Hmac(Bytes key)
    {
        if (key.size() > BLOCK_SIZE) {
            key = finish(State(), key, 0);
        }
        key.resize(BLOCK_SIZE, 0);

        Bytes innerKey, outerKey;
        for (uint8_t byte : key) {
            innerKey.push_back(byte ^ 0x36);
            outerKey.push_back(byte ^ 0x5c);
        }
        addBlock(inner, innerKey.data());
        addBlock(outer, outerKey.data());
    }

    Bytes sign(const Bytes& message) const
    {
        return finish(outer, finish(inner, message, BLOCK_SIZE), BLOCK_SIZE);
    }

private:
    State inner, outer;
};

// First block of PBKDF2 (RFC 8018), which is all a 32 byte result needs
Bytes pbkdf2(const string& password, const Bytes& salt, int iterations)
{
    Hmac hmac(Bytes(password.begin(), password.end()));
    Bytes message = salt;
    message.insert(message.end(), {0, 0, 0, 1});

    Bytes round = hmac.sign(message);
    Bytes result = round;
    for (int i = 1; i < iterations; ++i) {
        round = hmac.sign(round);
        for (size_t j = 0; j < result.size(); ++j) {
            result[j] ^= round[j];
        }
    }
    return result;
}

Bytes randomSalt()
{
    Bytes salt;
#ifndef _WIN32
    random_device source;
#endif
    while (salt.size() < SALT_SIZE) {
#ifdef _WIN32
        // random_device repeats the same values in some older MinGW versions
        unsigned int value;
        if (rand_s(&value) != 0) {
            throw runtime_error("Could not create a random salt");
        }
#else
        unsigned int value = source();
#endif
        salt.push_back(static_cast<uint8_t>(value));
    }
    return salt;
}

string toHex(const Bytes& bytes)
{
    const char* digits = "0123456789abcdef";
    string text;
    for (uint8_t byte : bytes) {
        text += digits[byte >> 4];
        text += digits[byte & 15];
    }
    return text;
}

Bytes fromHex(const string& text)
{
    Bytes bytes;
    for (size_t i = 0; i + 1 < text.size(); i += 2) {
        bytes.push_back(static_cast<uint8_t>(strtoul(text.substr(i, 2).c_str(), nullptr, 16)));
    }
    return bytes;
}
}

string hashPassword(const string& password)
{
    Bytes salt = randomSalt();
    return to_string(ITERATIONS) + "$" + toHex(salt) + "$" + toHex(pbkdf2(password, salt, ITERATIONS));
}

bool passwordMatches(const string& password, const string& stored)
{
    size_t first = stored.find('$');
    size_t second = stored.find('$', first + 1);
    if (first == string::npos || second == string::npos) {
        return false;
    }
    int iterations = atoi(stored.substr(0, first).c_str());
    if (iterations < 1) {
        return false;
    }
    string expected = stored.substr(second + 1);
    string actual = toHex(pbkdf2(password, fromHex(stored.substr(first + 1, second - first - 1)), iterations));

    // Compare every character, so the time taken does not give anything away
    unsigned char difference = expected.size() == actual.size() ? 0 : 1;
    for (size_t i = 0; i < actual.size() && i < expected.size(); ++i) {
        difference |= static_cast<unsigned char>(actual[i] ^ expected[i]);
    }
    return difference == 0;
}
