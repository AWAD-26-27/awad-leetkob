#include <algorithm>
#include <iostream>

namespace algorithm = std;

int main() {
    int a, b;
    std::cin >> a >> b;
    std::cout << algorithm::min(a, b) << '\n';
}
