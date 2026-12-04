<script setup>

</script>

<script>
export default {
  name: "Registration",
  data() {
    return {
      apiUrl: "http://localhost:3000/api/registration",
      roles: [],
      rolesLoading: false,
      rolesError: "",
      newUser: {
        name: "",
        email: "",
        password: "",
        role_id: "",
      },
      passwordAgain: "",
      showPassword: false,
      submitting: false,
      submitError: "",
      successMessage: "",
    };
  },
  computed: {
    selectableRoles() {
      return this.roles.filter((r) => r.role.toLowerCase() !== "admin");
    },
    isPasswordStrong() {
      const password = this.newUser.password;
      return (
        password.length >= 8 &&
        /\p{Ll}/u.test(password) && // kisbetű (ékezetes is)
        /\p{Lu}/u.test(password) && // nagybetű
        /[^\p{L}\p{N}\s]/u.test(password) // különleges karakter
      );
    },
    passwordsMismatch() {
      return (
        this.passwordAgain !== "" &&
        this.newUser.password !== this.passwordAgain
      );
    },
  },
  methods: {
    async loadRoles() {
      this.rolesLoading = true;
      this.rolesError = "";

      try {
        const response = await fetch(this.apiUrl);

        if (!response.ok) {
          console.error(`HTTP hiba: ${response.status}`);

          if (response.status === 404) {
            this.rolesError = "A szerepkörök nem találhatók.";
          } else if (response.status >= 500) {
            this.rolesError =
              "Szerverhiba történt. Kérjük, próbáld újra később.";
          } else {
            this.rolesError = "Nem sikerült betölteni a szerepköröket.";
          }
          return;
        }

        this.roles = await response.json();
      } catch (error) {
        console.error("Nem sikerült betölteni a szerepköröket:", error);
        this.rolesError =
          "Nem sikerült elérni a szervert. Ellenőrizd az internetkapcsolatot, majd próbáld újra.";
      } finally {
        this.rolesLoading = false;
      }
    },
    async register() {
      this.submitError = "";
      this.successMessage = "";

      if (!this.isPasswordStrong) {
        this.submitError = "A jelszó nem elég erős.";
        return;
      }
      if (this.newUser.password !== this.passwordAgain) {
        this.submitError = "Nem egyezik a két jelszó!";
        return;
      }

      this.submitting = true;

      try {
        const response = await fetch(this.apiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(this.newUser),
        });

        if (!response.ok) {
          console.error(`HTTP hiba: ${response.status}`);

          if (response.status === 409) {
            this.submitError = "Ez az e-mail cím már foglalt.";
          } else if (response.status >= 500) {
            this.submitError =
              "Szerverhiba történt. Kérjük, próbáld újra később.";
          } else {
            this.submitError =
              "Sikertelen regisztráció. Ellenőrizd a megadott adatokat.";
          }
          return;
        }

        this.successMessage = "Sikeres regisztráció!";
        this.resetForm();
      } catch (error) {
        console.error("Sikertelen regisztráció:", error);
        this.submitError = "Nem sikerült elérni a szervert. Próbáld újra.";
      } finally {
        this.submitting = false;
      }
    },
    resetForm() {
      this.newUser = { name: "", email: "", password: "", role_id: "" };
      this.passwordAgain = "";
      this.showPassword = false;
    },
  },
  mounted() {
    this.loadRoles();
  },
};
</script>

<template>
  <div class="flex flex-col min-h-screen items-center justify-center bg-gray-100 pt-3 font-sans text-justify">
    <div class="bg-white rounded-lg p-4 border-2 border-gray-200 lg:w-150 md:w-80 w-80 flex flex-wrap">
    <h1 class="text-center text-4xl p-4 flex-grow">Regisztráció</h1>

    <form @submit.prevent="register" class="p-2 "> 
    <div class="flex justify-between lg:w-80 md:w-72 w-72 p-1">
      <label for="username" class="flex-grow">Teljes név:</label>
      <input
        id="username"
        v-model.trim="newUser.name"
        type="text"
        name="username"
        placeholder="Kovács Aladár"
        autocomplete="name"
        maxlength="255"
        required
        class="bg-white rounded-lg text-gray-800 border-2 border-gray-200 lg:w-55 md:w-45 w-45"
      />
    </div>

    <div class="flex justify-between lg:w-80 md:w-72 w-72 p-1">
      <label for="email">E-mail cím:</label>
      <input
        id="email"
        v-model.trim="newUser.email"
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
        v-model="newUser.password"
        :type="showPassword ? 'text' : 'password'"
        name="password"
        autocomplete="new-password"
        minlength="8"
        required
        class="bg-white rounded-lg text-gray-800 border-2 border-gray-200 lg:w-55 md:w-45 w-45"
      />
      </div>

      <p :class="{ 'error-text': newUser.password && !isPasswordStrong }" class="p-1 lg:w-140 md:w-70 w-70">
        <strong>
        Kérem adjon meg erős jelszót! Legalább 8 karakter, legyen benne kis- és
        nagybetű és különleges szimbólum.
        </strong>
      </p>

      <div class="flex justify-between lg:w-80 md:w-72 w-72 p-1">
      <label for="passwordAgain">Jelszó ismét:</label>
      <input
        id="passwordAgain"
        v-model="passwordAgain"
        :type="showPassword ? 'text' : 'password'"
        name="passwordAgain"
        autocomplete="new-password"
        required
         class="bg-white rounded-lg text-gray-800 border-2 border-gray-200 lg:w-55 md:w-45 w-45"
      />
      </div>

      <p v-if="passwordsMismatch" class="error-text text-red-600 p-2 flex justify-between w-115">
        Nem egyezik a két jelszó!
      </p>

      <label>
        <input v-model="showPassword" type="checkbox" />
        Jelszó mutatása
      </label>

      <div class="flex justify-between w-60 p-1">
      <label for="role">Szerepkör:</label>
      <select
        id="role"
        v-model="newUser.role_id"
        name="role"
        :disabled="rolesLoading || !!rolesError"
        required
        class="bg-gray-200 rounded-lg text-gray-800 border-2 border-gray-300"
      >
        <option value="" disabled>
          {{ rolesLoading ? "Betöltés..." : "Válassz szerepkört" }}
        </option>
        <option v-for="role in selectableRoles" :key="role.id" :value="role.id">
          {{ role.role }}
        </option>
      </select>
      </div>

      <div v-if="rolesError" class="error text-red-600 p-2 flex justify-between lg:w-115 md:w-50 w-50" role="alert">
        <div class="lg:w-80 w-75">
        <span>{{ rolesError }}</span>
        </div>
        <div class="lg:mt-3 md:ml-7 ml-7 mt-10">
        <button type="button" @click="loadRoles" class="bg-red-600 rounded-lg p-1 text-white 
        hover:bg-red-900 focus:outline-none focus:ring-2 focus:ring-opacity-50">Újrapróbálás</button>
        </div>
      </div>

      <div v-if="submitError" class="error text-red-600 p-2 flex justify-between w-115" role="alert">{{ submitError }}</div>
      <div v-if="successMessage" class="success" role="status">
        {{ successMessage }}
      </div>

      <button
        type="submit"
        :disabled="submitting || rolesLoading || !!rolesError"
        class="
        bg-blue-600 rounded-lg p-1 text-white 
        hover:bg-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-800 focus:ring-opacity-50"
      >
        {{ submitting ? "Küldés..." : "Regisztráció" }}
      </button>
    </form>
  </div>
    
  <div class="bg-white rounded-lg p-4 text-blue-800 border-2 border-gray-200 lg:w-150 md:w-80 w-80 mb-3 mt-3">
    <footer class="text-center">
      <h3>Siófoki SZC Mathiász János Technikum, Gimnázium és Kollégium</h3>
      <p>&copy; 2026.</p>
    </footer>
  </div>
  </div>
</template> 
