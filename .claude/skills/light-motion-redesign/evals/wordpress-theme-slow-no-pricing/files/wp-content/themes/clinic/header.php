<!doctype html>
<html <?php language_attributes(); ?>>
<head>
<meta charset="<?php bloginfo('charset'); ?>">
<meta name="viewport" content="width=device-width, initial-scale=1">
<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<header class="site-header">
  <a href="<?php echo esc_url(home_url('/')); ?>">Northside Physio</a>
  <nav aria-label="Primary">
    <a href="#services">Services</a>
    <a href="#team">Team</a>
    <a href="#pricing">Prices</a>
    <a href="#contact">Book a visit</a>
  </nav>
</header>
