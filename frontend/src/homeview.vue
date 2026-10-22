<script setup>
import { films } from "../backend/film_name.sql";
</script>

<template>
  <main class="container">
    <section class="hero">
      <h1>Check our films.</h1>
    </section>

    <section class="products-section">
      <div class="section-heading">
        <h2>Our films</h2>
      </div>

      <div class="product-grid">
        <RouterLink
          v-for="film in films"
          :key="film.id"
          :to="`/film/${film.id}`"
          class="product-card"
        >

          <div class="films-info">
            <h3>{{ film.name }}</h3>

            <div class="film-bottom">
              <span class="view-link">View →</span>
            </div>
          </div>
        </RouterLink>
      </div>
    </section>
  </main>
</template>