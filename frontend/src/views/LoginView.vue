<script setup></script>

<script>
export default {
  name: "LoginView",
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
  <div class="flex flex-col min-h-screen items-center justify-center bg-gray-100 font-sans text-justify">
  <div class="bg-white rounded-lg p-4 border-2 border-gray-200 lg:w-150 md:w-80 w-80 flex flex-col flex-wrap">
    <h1 class="text-center text-4xl p-6 flex-grow">Belépés</h1>

    <form @submit.prevent="login">
      <div class="flex justify-between lg:w-80 md:w-72 w-72 p-1">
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
        class="bg-white rounded-lg text-gray-800 border-2 border-gray-200 lg:w-55 md:w-45 w-45"
      />
      </div>

      <div class="flex justify-between lg:w-80 md:w-72 w-72 p-1">
      <label for="password">Jelszó:</label>
      <input
        id="password"
        v-model="user.password"
        :type="showPassword ? 'text' : 'password'"
        name="password"
        autocomplete="current-password"
        required
        class="bg-white rounded-lg text-gray-800 border-2 border-gray-200 lg:w-55 md:w-45 w-45"
      />
       </div>

       <div class="flex justify-between lg:w-80 md:w-72 w-72 p-1">
      <label>
        <input v-model="showPassword" type="checkbox" />
        Jelszó mutatása
      </label>
      </div>

      <div v-if="submitError" class="error text-red-600 p-2 flex justify-between w-115" role="alert">{{ submitError }}</div>
      <div v-if="successMessage" class="success" role="status">
        {{ successMessage }}
      </div>

      <div class="">
      <button type="submit" :disabled="submitting" class="bg-blue-600 rounded-lg p-1 text-white 
        hover:bg-blue-900 focus:outline-none focus:ring-2 w-25 focus:ring-blue-800 focus:ring-opacity-50">
        {{ submitting ? "Küldés..." : "Belépés" }}
      </button>
    </div>
    </form>
    </div>

    <div class="bg-white rounded-lg p-4 text-blue-800 border-2 border-gray-200 lg:w-150 md:w-80 w-80 mt-3">
    <footer class="text-center">
      <h3>Siófoki SZC Mathiász János Technikum, Gimnázium és Kollégium</h3>
      <p>&copy; 2026.</p>
    </footer> 
    
    </div>
  </div>
</template>