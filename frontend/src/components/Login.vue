<script setup></script>

<script>
export default {
  name: "Login",
  data() {
    return {
      apiUrl: "http://localhost:3000/api/login",
      user: {
        email: "",
        password: "",
      },
      showPassword: false,
      submitting: false,
      submitError: "",
      successMessage: "",
    };
  },
  methods: {
    async login() {
      this.submitError = "";
      this.successMessage = "";
      this.submitting = true;

      try {
        const response = await fetch(this.apiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(this.user),
        });

        if (!response.ok) {
          console.error(`HTTP hiba: ${response.status}`);

          if (response.status === 401) {
            this.submitError = "Hibás e-mail cím vagy jelszó.";
          } else if (response.status >= 500) {
            this.submitError = "Szerverhiba történt. Kérjük, próbáld újra később.";
          } else {
            this.submitError = "Sikertelen belépés. Ellenőrizd a megadott adatokat.";
          }
          return;
        }

        this.successMessage = "Sikeres belépés!";
        this.user.password = "";

        // Itt lehet átirányítani, pl.: this.$router.push("/");

      } catch (error) {
        console.error("Sikertelen belépés:", error);
        this.submitError = "Nem sikerült elérni a szervert. Próbáld újra.";
      } finally {
        this.submitting = false;
      }
    },
  },
};
</script>

<template>
  <div>
    <h1>Belépés</h1>

    <form @submit.prevent="login">
      <label for="email">E-mail cím:</label>
      <input
        id="email"
        v-model.trim="user.email"
        type="email"
        name="email"
        placeholder="k.aladar.2000@gmail.com"
        autocomplete="email"
        maxlength="255"
        required
      />

      <label for="password">Jelszó:</label>
      <input
        id="password"
        v-model="user.password"
        :type="showPassword ? 'text' : 'password'"
        name="password"
        autocomplete="current-password"
        required
      />

      <label>
        <input v-model="showPassword" type="checkbox" />
        Jelszó mutatása
      </label>

      <div v-if="submitError" class="error" role="alert">{{ submitError }}</div>
      <div v-if="successMessage" class="success" role="status">
        {{ successMessage }}
      </div>

      <button type="submit" :disabled="submitting">
        {{ submitting ? "Küldés..." : "Belépés" }}
      </button>
    </form>

    <footer>
      <h3>Siófoki SZC Mathiász János Technikum, Gimnázium és Kollégium</h3>
      <p>&copy; 2026.</p>
    </footer>
  </div>
</template>