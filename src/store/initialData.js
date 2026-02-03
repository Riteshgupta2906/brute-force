
export const initialQuestionLists = [
    {
      id: 'two-pointers',
      title: 'Two Pointers',
      subtopics: [
        {
          title: "Running from both ends of an array",
          description: "The first type of problems are, having two pointers at left and right end of array, then moving them to the center while processing something with them.",
          questions: [
            { id: "two-sum-ii", title: "Two Sum II - Input Array Is Sorted", url: "https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/", isKey: true, completed: false, review: false },
            { id: "3sum", title: "3Sum", url: "https://leetcode.com/problems/3sum/", completed: false, review: false },
            { id: "4sum", title: "4Sum", url: "https://leetcode.com/problems/4sum/", completed: false, review: false },
            { id: "num-subseq", title: "Number of Subsequences", url: "https://leetcode.com/problems/number-of-subsequences-that-satisfy-the-given-sum-condition/", completed: false, review: false },
            { id: "two-sum-iv", title: "Two Sum IV - Input is a BST", url: "https://leetcode.com/problems/two-sum-iv-input-is-a-bst/", completed: false, review: false },
            { id: "sum-square", title: "Sum of Square Numbers", url: "https://leetcode.com/problems/sum-of-square-numbers/", completed: false, review: false },
            { id: "boats", title: "Boats to Save People", url: "https://leetcode.com/problems/boats-to-save-people/", completed: false, review: false },
            { id: "min-max-pair", title: "Minimize Maximum Pair Sum in Array", url: "https://leetcode.com/problems/minimize-maximum-pair-sum-in-array/", completed: false, review: false },
            { id: "3sum-multi", title: "3Sum With Multiplicity", url: "https://leetcode.com/problems/3sum-with-multiplicity/", completed: false, review: false },
            { id: "trapping-rain", title: "Trapping Rain Water", url: "https://leetcode.com/problems/trapping-rain-water/", isKey: true, completed: false, review: false },
            { id: "container-water", title: "Container With Most Water", url: "https://leetcode.com/problems/container-with-most-water/", completed: false, review: false },
            { id: "next-perm", title: "Next Permutation", url: "https://leetcode.com/problems/next-permutation/", isKey: true, completed: false, review: false },
            { id: "next-greater-iii", title: "Next Greater Element III", url: "https://leetcode.com/problems/next-greater-element-iii/", completed: false, review: false },
            { id: "min-swaps", title: "Minimum Adjacent Swaps to Reach the Kth Smallest Number", url: "https://leetcode.com/problems/minimum-adjacent-swaps-to-reach-the-kth-smallest-number/", completed: false, review: false },
            { id: "valid-palindrome", title: "Valid Palindrome", url: "https://leetcode.com/problems/valid-palindrome/", completed: false, review: false },
            { id: "reverse-string", title: "Reverse String", url: "https://leetcode.com/problems/reverse-string/", isKey: true, completed: false, review: false },
            { id: "reverse-vowels", title: "Reverse Vowels of a String", url: "https://leetcode.com/problems/reverse-vowels-of-a-string/", completed: false, review: false },
            { id: "valid-palindrome-ii", title: "Valid Palindrome II", url: "https://leetcode.com/problems/valid-palindrome-ii/", completed: false, review: false },
            { id: "reverse-letters", title: "Reverse Only Letters", url: "https://leetcode.com/problems/reverse-only-letters/", completed: false, review: false },
            { id: "remove-element", title: "Remove Element", url: "https://leetcode.com/problems/remove-element/", completed: false, review: false },
            { id: "sort-colors", title: "Sort Colors", url: "https://leetcode.com/problems/sort-colors/", completed: false, review: false },
            { id: "flipping-image", title: "Flipping an Image", url: "https://leetcode.com/problems/flipping-an-image/", completed: false, review: false },
            { id: "squares-sorted", title: "Squares of a Sorted Array", url: "https://leetcode.com/problems/squares-of-a-sorted-array/", completed: false, review: false },
            { id: "sort-parity", title: "Sort Array By Parity", url: "https://leetcode.com/problems/sort-array-by-parity/", completed: false, review: false },
            { id: "sort-parity-ii", title: "Sort Array By Parity II", url: "https://leetcode.com/problems/sort-array-by-parity-ii/", completed: false, review: false },
            { id: "pancake", title: "Pancake Sorting", url: "https://leetcode.com/problems/pancake-sorting/", completed: false, review: false },
            { id: "reverse-prefix", title: "Reverse Prefix of Word", url: "https://leetcode.com/problems/reverse-prefix-of-word/", completed: false, review: false },
            { id: "reverse-string-ii", title: "Reverse String II", url: "https://leetcode.com/problems/reverse-string-ii/", completed: false, review: false },
            { id: "reverse-words", title: "Reverse Words in a String", url: "https://leetcode.com/problems/reverse-words-in-a-string/", completed: false, review: false },
            { id: "reverse-words-iii", title: "Reverse Words in a String III", url: "https://leetcode.com/problems/reverse-words-in-a-string-iii/", completed: false, review: false },
            { id: "bag-tokens", title: "Bag of Tokens", url: "https://leetcode.com/problems/bag-of-tokens/", completed: false, review: false },
            { id: "di-string", title: "DI String Match", url: "https://leetcode.com/problems/di-string-match/", completed: false, review: false },
            { id: "min-length", title: "Minimum Length of String After Deleting Similar Ends", url: "https://leetcode.com/problems/minimum-length-of-string-after-deleting-similar-ends/", completed: false, review: false },
            { id: "sentence-sim-iii", title: "Sentence Similarity III", url: "https://leetcode.com/problems/sentence-similarity-iii/", completed: false, review: false },
            { id: "k-closest", title: "Find K Closest Elements", url: "https://leetcode.com/problems/find-k-closest-elements/", completed: false, review: false },
            { id: "shortest-dist", title: "Shortest Distance to a Character", url: "https://leetcode.com/problems/shortest-distance-to-a-character/", completed: false, review: false }
          ]
        },
        {
          title: "Slow & Fast Pointers",
          description: "Next type is using two pointers with different speed of movement. Typically they starts from the left end, then the first pointer advances fast and give some feedback to the slow pointer and do some calculation.",
          questions: [
            { id: "linked-list-cycle", title: "Linked List Cycle", url: "https://leetcode.com/problems/linked-list-cycle/", isKey: true, completed: false, review: false },
            { id: "linked-list-cycle-ii", title: "Linked List Cycle II", url: "https://leetcode.com/problems/linked-list-cycle-ii/", completed: false, review: false },
            { id: "remove-nth", title: "Remove Nth Node From End of List", url: "https://leetcode.com/problems/remove-nth-node-from-end-of-list/", completed: false, review: false },
            { id: "rotate-list", title: "Rotate List", url: "https://leetcode.com/problems/rotate-list/", completed: false, review: false },
            { id: "reorder-list", title: "Reorder List", url: "https://leetcode.com/problems/reorder-list/", completed: false, review: false },
            { id: "palindrome-list", title: "Palindrome Linked List", url: "https://leetcode.com/problems/palindrome-linked-list/", completed: false, review: false },
            { id: "find-duplicate", title: "Find the Duplicate Number", url: "https://leetcode.com/problems/find-the-duplicate-number/", isKey: true, completed: false, review: false },
            { id: "circular-array", title: "Circular Array Loop", url: "https://leetcode.com/problems/circular-array-loop/", completed: false, review: false },
            { id: "num-subarrays", title: "Number of Subarrays with Bounded Maximum", url: "https://leetcode.com/problems/number-of-subarrays-with-bounded-maximum/", isKey: true, completed: false, review: false },
            { id: "kth-smallest", title: "Find K-th Smallest Pair Distance", url: "https://leetcode.com/problems/find-k-th-smallest-pair-distance/", completed: false, review: false },
            { id: "moving-stones", title: "Moving Stones Until Consecutive II", url: "https://leetcode.com/problems/moving-stones-until-consecutive-ii/", completed: false, review: false },
            { id: "count-pairs", title: "Count Pairs of Nodes", url: "https://leetcode.com/problems/count-pairs-of-nodes/", completed: false, review: false },
            { id: "count-binary", title: "Count Binary Substrings", url: "https://leetcode.com/problems/count-binary-substrings/", completed: false, review: false },
            { id: "k-diff", title: "K-diff Pairs in an Array", url: "https://leetcode.com/problems/k-diff-pairs-in-an-array/", completed: false, review: false },
            { id: "rotate-box", title: "Rotating the Box", url: "https://leetcode.com/problems/rotating-the-box/", isKey: true, completed: false, review: false },
            { id: "rotate-array", title: "Rotate Array", url: "https://leetcode.com/problems/rotate-array/", completed: false, review: false },
            { id: "string-compression", title: "String Compression", url: "https://leetcode.com/problems/string-compression/", isKey: true, completed: false, review: false },
            { id: "last-substring", title: "Last Substring in Lexicographical Order", url: "https://leetcode.com/problems/last-substring-in-lexicographical-order/", completed: false, review: false },
            { id: "remove-duplicates", title: "Remove Duplicates from Sorted Array", url: "https://leetcode.com/problems/remove-duplicates-from-sorted-array/", isKey: true, completed: false, review: false },
            { id: "remove-duplicates-ii", title: "Remove Duplicates from Sorted Array II", url: "https://leetcode.com/problems/remove-duplicates-from-sorted-array-ii/", completed: false, review: false },
            { id: "remove-duplicates-list-ii", title: "Remove Duplicates from Sorted List II", url: "https://leetcode.com/problems/remove-duplicates-from-sorted-list-ii/", completed: false, review: false },
            { id: "duplicate-zeros", title: "Duplicate Zeros", url: "https://leetcode.com/problems/duplicate-zeros/", completed: false, review: false },
            { id: "statistics", title: "Statistics from a Large Sample", url: "https://leetcode.com/problems/statistics-from-a-large-sample/", completed: false, review: false },
            { id: "partition-labels", title: "Partition Labels", url: "https://leetcode.com/problems/partition-labels/", completed: false, review: false },
            { id: "magical-string", title: "Magical String", url: "https://leetcode.com/problems/magical-string/", completed: false, review: false },
            { id: "friends", title: "Friends Of Appropriate Ages", url: "https://leetcode.com/problems/friends-of-appropriate-ages/", completed: false, review: false },
            { id: "longest-mountain", title: "Longest Mountain in Array", url: "https://leetcode.com/problems/longest-mountain-in-array/", completed: false, review: false },
            { id: "shortest-subarray", title: "Shortest Subarray to be Removed to Make Array Sorted", url: "https://leetcode.com/problems/shortest-subarray-to-be-removed-to-make-array-sorted/", completed: false, review: false }
          ]
        },
        {
          title: "Running from beginning of 2 arrays / Merging 2 arrays",
          description: "In this category, you will be given 2 arrays or lists, then have to process them with individual pointers.",
          questions: [
            { id: "merge-sorted", title: "Merge Sorted Array", url: "https://leetcode.com/problems/merge-sorted-array/", isKey: true, completed: false, review: false },
            { id: "heaters", title: "Heaters", url: "https://leetcode.com/problems/heaters/", completed: false, review: false },
            { id: "distance-value", title: "Find the Distance Value Between Two Arrays", url: "https://leetcode.com/problems/find-the-distance-value-between-two-arrays/", completed: false, review: false },
            { id: "intersection-list", title: "Intersection of Two Linked Lists", url: "https://leetcode.com/problems/intersection-of-two-linked-lists/", isKey: true, completed: false, review: false },
            { id: "intersection-arrays", title: "Intersection of Two Arrays", url: "https://leetcode.com/problems/intersection-of-two-arrays/", completed: false, review: false },
            { id: "intersection-arrays-ii", title: "Intersection of Two Arrays II", url: "https://leetcode.com/problems/intersection-of-two-arrays-ii/", completed: false, review: false },
            { id: "strstr", title: "Implement strStr()", url: "https://leetcode.com/problems/implement-strstr/", isKey: true, completed: false, review: false },
            { id: "longest-word", title: "Longest Word in Dictionary through Deleting", url: "https://leetcode.com/problems/longest-word-in-dictionary-through-deleting/", completed: false, review: false },
            { id: "long-pressed", title: "Long Pressed Name", url: "https://leetcode.com/problems/long-pressed-name/", completed: false, review: false },
            { id: "longest-uncommon", title: "Longest Uncommon Subsequence II", url: "https://leetcode.com/problems/longest-uncommon-subsequence-ii/", completed: false, review: false },
            { id: "compare-version", title: "Compare Version Numbers", url: "https://leetcode.com/problems/compare-version-numbers/", completed: false, review: false },
            { id: "camelcase", title: "Camelcase Matching", url: "https://leetcode.com/problems/camelcase-matching/", completed: false, review: false },
            { id: "expressive", title: "Expressive Words", url: "https://leetcode.com/problems/expressive-words/", completed: false, review: false },
            { id: "median-finder", title: "Find Median from Data Stream", url: "https://leetcode.com/problems/find-median-from-data-stream/", isKey: true, completed: false, review: false },
            { id: "partition-min-sum", title: "Partition Array Into Two Arrays to Minimize Sum Difference", url: "https://leetcode.com/problems/partition-array-into-two-arrays-to-minimize-sum-difference/", isKey: true, completed: false, review: false },
            { id: "closest-subseq", title: "Closest Subsequence Sum", url: "https://leetcode.com/problems/closest-subsequence-sum/", completed: false, review: false },
            { id: "ways-to-split", title: "Ways to Split Array Into Three Subarrays", url: "https://leetcode.com/problems/ways-to-split-array-into-three-subarrays/", completed: false, review: false },
            { id: "3sum-closest", title: "3Sum Closest", url: "https://leetcode.com/problems/3sum-closest/", completed: false, review: false },
            { id: "valid-triangle", title: "Valid Triangle Number", url: "https://leetcode.com/problems/valid-triangle-number/", completed: false, review: false },
            { id: "shortest-unsorted", title: "Shortest Unsorted Continuous Subarray", url: "https://leetcode.com/problems/shortest-unsorted-continuous-subarray/", completed: false, review: false },
            { id: "most-profit", title: "Most Profit Assigning Work", url: "https://leetcode.com/problems/most-profit-assigning-work/", completed: false, review: false },
            { id: "largest-merge", title: "Largest Merge of Two Strings", url: "https://leetcode.com/problems/largest-merge-of-two-strings/", completed: false, review: false },
            { id: "swap-adjacent", title: "Swap Adjacent in LR String", url: "https://leetcode.com/problems/swap-adjacent-in-lr-string/", completed: false, review: false }
          ]
        },
        {
          title: "Split & Merge of an array / Divide & Conquer",
          description: "The last one is similiar to previous category but there is one thing is added. First, you need to split the given list into 2 separate lists and then do two pointers approach to merge or unify them.",
          questions: [
            { id: "partition-list", title: "Partition List", url: "https://leetcode.com/problems/partition-list/", isKey: true, completed: false, review: false },
            { id: "sort-list", title: "Sort List", url: "https://leetcode.com/problems/sort-list/", isKey: true, completed: false, review: false }
          ]
        }
      ]
    }
  ];
