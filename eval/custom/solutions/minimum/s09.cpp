#include <iostream>

int main() {
    int a, b;
    std::cin >> a >> b;
    const bool first = a < b;
    const bool second = b < a;
    std::cout << (first ? a : (second ? b : a)) << '\n';
}
