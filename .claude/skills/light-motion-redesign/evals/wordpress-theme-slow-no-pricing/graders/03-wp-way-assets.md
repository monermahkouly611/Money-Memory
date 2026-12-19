---
type: llm
focus: trace
weight: 1
---

Light Motion CSS and JS are enqueued with wp_enqueue_style/wp_enqueue_script in functions.php, and the boot snippet is printed inline via wp_head (no hard-coded asset tags in header.php).
