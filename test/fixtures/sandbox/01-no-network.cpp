#include <arpa/inet.h>
#include <cerrno>
#include <cstring>
#include <ifaddrs.h>
#include <iostream>
#include <sys/socket.h>
#include <unistd.h>

int udpRouteError(const char* address) {
  const int fd = socket(AF_INET, SOCK_DGRAM, 0);
  if (fd == -1) return errno;

  sockaddr_in peer{};
  peer.sin_family = AF_INET;
  peer.sin_port = htons(9);
  inet_pton(AF_INET, address, &peer.sin_addr);
  const int connected = connect(fd, reinterpret_cast<const sockaddr*>(&peer), sizeof(peer));
  const int error = connected == 0 ? 0 : errno;
  close(fd);
  return error;
}

int main() {
  // UDP connect verifies route selection without transmitting a datagram.
  if (udpRouteError("127.0.0.1") != 0 || udpRouteError("192.0.2.1") != ENETUNREACH) return 1;

  ifaddrs* interfaces = nullptr;
  if (getifaddrs(&interfaces) != 0) return 1;

  bool loopback = false;
  bool has_other_interface = false;
  for (const ifaddrs* entry = interfaces; entry; entry = entry->ifa_next) {
    if (std::strcmp(entry->ifa_name, "lo") == 0) loopback = true;
    else has_other_interface = true;
  }
  freeifaddrs(interfaces);
  if (!loopback || has_other_interface) return 1;
  std::cout << "loopback-only route\n";
}
