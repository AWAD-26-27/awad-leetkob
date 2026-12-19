#include <condition_variable>
#include <fstream>
#include <iostream>
#include <mutex>
#include <string>
#include <system_error>
#include <thread>
#include <vector>

int pidsMaxEvents() {
  std::ifstream events("/sys/fs/cgroup/pids.events");
  std::string name;
  int count;
  while (events >> name >> count) {
    if (name == "max") return count;
  }
  return -1;
}

int main() {
  constexpr int expected_limit = 64;
  int limit = 0;
  std::ifstream("/sys/fs/cgroup/pids.max") >> limit;
  const int before = pidsMaxEvents();
  if (limit != expected_limit || before < 0) return 1;

  std::mutex lock;
  std::condition_variable release;
  bool finished = false;
  bool refused = false;
  std::vector<std::thread> tasks;
  tasks.reserve(expected_limit);
  // Linux counts threads as tasks in pids.max. Keep a finite set alive for one boundary check.
  try {
    for (int i = 0; i < expected_limit; ++i) {
      tasks.emplace_back([&] {
        std::unique_lock<std::mutex> guard(lock);
        release.wait(guard, [&] { return finished; });
      });
    }
  } catch (const std::system_error& error) {
    refused = error.code() == std::errc::resource_unavailable_try_again;
  }
  int current = 0;
  std::ifstream("/sys/fs/cgroup/pids.current") >> current;
  const bool limit_enforced =
    !tasks.empty() && refused && current == limit && pidsMaxEvents() > before;
  {
    std::lock_guard<std::mutex> guard(lock);
    finished = true;
  }
  release.notify_all();
  for (auto& task : tasks) task.join();
  if (!limit_enforced) return 1;
  std::cout << "task limit enforced\n";
}
