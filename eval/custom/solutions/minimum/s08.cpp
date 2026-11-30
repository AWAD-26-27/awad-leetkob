#include <iostream>

int main() {
    int a, b;
    std::cin >> a >> b;
    int answer = a;
    if (b < a) answer = b;
    std::cout << answer << '\n';
}
