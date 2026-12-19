<?php
add_action('wp_enqueue_scripts', function () {
    wp_enqueue_style('clinic', get_stylesheet_uri(), [], '1.0');
});
add_theme_support('title-tag');
