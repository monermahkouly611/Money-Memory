<?php get_header(); ?>
<main>
  <section class="hero">
    <h1>Move without pain again</h1>
    <p>Physiotherapy for back, neck and sports injuries, with a first assessment within three days.</p>
    <a class="button" href="#contact">Book an assessment</a>
  </section>

  <section id="services" class="services">
    <h2>Services</h2>
    <ul>
      <li><h3>Back and neck</h3><p>Hands-on treatment and an exercise plan you can follow at home.</p></li>
      <li><h3>Sports injuries</h3><p>From sprains to post-surgery rehab, with a clear return-to-sport timeline.</p></li>
      <li><h3>Posture clinic</h3><p>Desk setup advice and strength work for people who sit all day.</p></li>
    </ul>
  </section>

  <section id="team" class="team">
    <h2>Our team</h2>
    <p>Five registered physiotherapists, each with at least eight years of clinical experience.</p>
  </section>

  <section id="pricing" class="pricing">
    <h2>Prices</h2>
    <table>
      <tr><th>Visit</th><th>Length</th><th>Price</th></tr>
      <tr><td>First assessment</td><td>60 minutes</td><td>£75</td></tr>
      <tr><td>Follow-up</td><td>40 minutes</td><td>£55</td></tr>
    </table>
  </section>

  <section id="contact" class="contact">
    <h2>Book a visit</h2>
    <form action="/book" method="post">
      <label>Name <input type="text" name="name" required></label>
      <label>Phone <input type="tel" name="phone" required></label>
      <button class="button" type="submit">Request a call back</button>
    </form>
  </section>
</main>
<?php get_footer(); ?>
