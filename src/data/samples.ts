import type { ProgrammingLanguage } from '../shared/types';

export const DEBUG_SAMPLES: Record<ProgrammingLanguage, { title: string; code: string }> = {
  python: {
    title: 'Average score calculator (ZeroDivision & off-by-one)',
    code: `def calculate_average(scores):
    total = 0
    for i in range(len(scores) + 1):
        total += scores[i]
    return total / len(scores)

student_scores = [85, 92, 78, 90]
print("Average:", calculate_average(student_scores))
print("Empty list:", calculate_average([]))`,
  },
  javascript: {
    title: 'Find duplicate usernames (assignment vs equality)',
    code: `function findDuplicates(users) {
  const duplicates = [];
  for (let i = 0; i < users.length; i++) {
    for (let j = i; j < users.length; j++) {
      if (users[i] = users[j]) {
        duplicates.push(users[i]);
      }
    }
  }
  return duplicates;
}

console.log(findDuplicates(["maya", "liam", "maya", "noah"]));`,
  },
  java: {
    title: 'Palindrome checker (string reference & index bug)',
    code: `public class PalindromeCheck {
    public static boolean isPalindrome(String input) {
        String reversed = "";
        for (int i = input.length(); i >= 0; i--) {
            reversed += input.charAt(i);
        }
        return input == reversed;
    }

    public static void main(String[] args) {
        System.out.println(isPalindrome("racecar"));
    }
}`,
  },
  cpp: {
    title: 'Binary search (integer overflow & loop bound)',
    code: `#include <iostream>
#include <vector>
using namespace std;

int binarySearch(vector<int>& arr, int target) {
    int left = 0;
    int right = arr.size();
    while (left <= right) {
        int mid = (left + right) / 2;
        if (arr[mid] == target) return mid;
        else if (arr[mid] < target) left = mid;
        else right = mid;
    }
    return -1;
}

int main() {
    vector<int> nums = {2, 5, 8, 12, 16, 23};
    cout << binarySearch(nums, 10) << endl;
    return 0;
}`,
  },
};

export const OPTIMIZE_SAMPLES: Record<ProgrammingLanguage, { title: string; code: string }> = {
  python: {
    title: 'Find common elements (O(n^2) list scan)',
    code: `def find_common(list_a, list_b):
    common = []
    for item in list_a:
        if item in list_b and item not in common:
            common.append(item)
    return common

a = [i for i in range(5000)]
b = [i for i in range(2500, 7500)]
print(len(find_common(a, b)))`,
  },
  javascript: {
    title: 'Two Sum pair lookup (nested loop)',
    code: `function twoSum(nums, target) {
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[i] + nums[j] === target) {
        return [i, j];
      }
    }
  }
  return [];
}

console.log(twoSum([2, 7, 11, 15, 22, 31], 29));`,
  },
  java: {
    title: 'String concatenation in loop',
    code: `public class ReportBuilder {
    public static String buildCsv(String[] rows) {
        String output = "";
        for (int i = 0; i < rows.length; i++) {
            output = output + rows[i];
            if (i < rows.length - 1) {
                output = output + ",";
            }
        }
        return output;
    }
}`,
  },
  cpp: {
    title: 'Fibonacci recursive calculation',
    code: `#include <iostream>
using namespace std;

int fib(int n) {
    if (n <= 1) return n;
    return fib(n - 1) + fib(n - 2);
}

int main() {
    cout << fib(40) << endl;
    return 0;
}`,
  },
};

export const EXPLAIN_SAMPLES: Record<ProgrammingLanguage, { title: string; code: string }> = {
  python: {
    title: 'LRU-style memoized factorial',
    code: `from functools import lru_cache

@lru_cache(maxsize=None)
def factorial(n: int) -> int:
    if n < 0:
        raise ValueError("Input must be non-negative")
    if n <= 1:
        return 1
    return n * factorial(n - 1)

results = [factorial(k) for k in range(6)]
print(results)`,
  },
  javascript: {
    title: 'Debounce utility function',
    code: `function debounce(fn, delayMs) {
  let timerId = null;
  return function (...args) {
    clearTimeout(timerId);
    timerId = setTimeout(() => {
      fn.apply(this, args);
    }, delayMs);
  };
}

const logSearch = debounce((query) => {
  console.log("Searching:", query);
}, 300);`,
  },
  java: {
    title: 'Generic stack wrapper',
    code: `import java.util.ArrayDeque;
import java.util.Deque;

public class SimpleStack<T> {
    private final Deque<T> items = new ArrayDeque<>();

    public void push(T value) {
        items.push(value);
    }

    public T pop() {
        if (items.isEmpty()) {
            throw new IllegalStateException("Stack is empty");
        }
        return items.pop();
    }
}`,
  },
  cpp: {
    title: 'Two-pointer array reversal',
    code: `#include <iostream>
#include <vector>
#include <utility>

void reverseInPlace(std::vector<int>& values) {
    std::size_t left = 0;
    std::size_t right = values.size();
    while (left < right) {
        --right;
        std::swap(values[left], values[right]);
        ++left;
    }
}`,
  },
};
