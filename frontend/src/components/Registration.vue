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
  <div>
    <h1>Regisztráció</h1>

    <form @submit.prevent="register">
      <label for="username">Teljes név:</label>
      <input
        id="username"
        v-model.trim="newUser.name"
        type="text"
        name="username"
        placeholder="Kovács Aladár"
        autocomplete="name"
        maxlength="255"
        required
      />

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
      />

      <label for="password">Jelszó:</label>
      <input
        id="password"
        v-model="newUser.password"
        :type="showPassword ? 'text' : 'password'"
        name="password"
        autocomplete="new-password"
        minlength="8"
        required
      />
      <p :class="{ 'error-text': newUser.password && !isPasswordStrong }">
        Kérem adjon meg erős jelszót! Legalább 8 karakter, legyen benne kis- és
        nagybetű és különleges szimbólum.
      </p>

      <label for="passwordAgain">Jelszó ismét:</label>
      <input
        id="passwordAgain"
        v-model="passwordAgain"
        :type="showPassword ? 'text' : 'password'"
        name="passwordAgain"
        autocomplete="new-password"
        required
      />
      <p v-if="passwordsMismatch" class="error-text">
        Nem egyezik a két jelszó!
      </p>

      <label>
        <input v-model="showPassword" type="checkbox" />
        Jelszó mutatása
      </label>

      <label for="role">Szerepkör:</label>
      <select
        id="role"
        v-model="newUser.role_id"
        name="role"
        :disabled="rolesLoading || !!rolesError"
        required
      >
        <option value="" disabled>
          {{ rolesLoading ? "Betöltés..." : "Válassz szerepkört" }}
        </option>
        <option v-for="role in selectableRoles" :key="role.id" :value="role.id">
          {{ role.role }}
        </option>
      </select>

      <div v-if="rolesError" class="error" role="alert">
        <span>{{ rolesError }}</span>
        <button type="button" @click="loadRoles">Újrapróbálás</button>
      </div>

      <div v-if="submitError" class="error" role="alert">{{ submitError }}</div>
      <div v-if="successMessage" class="success" role="status">
        {{ successMessage }}
      </div>

      <button
        type="submit"
        :disabled="submitting || rolesLoading || !!rolesError"
      >
        {{ submitting ? "Küldés..." : "Regisztráció" }}
      </button>
    </form>

    <footer>
      <h3>Siófoki SZC Mathiász János Technikum, Gimnázium és Kollégium</h3>
      <p>&copy; 2026.</p>
    </footer>
  </div>
</template> 
