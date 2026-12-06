<script>
import { auth, clearAuth } from "./auth";

export default {
  name: "App",
  data() {
    return { auth };
  },
  computed: {
    isAdmin() {
      return this.auth.user?.role === "Admin";
    },
  },
  methods: {
    logout() {
      clearAuth();
      this.$router.push("/login");
    },
  },
};
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <header class="border-b border-slate-200 bg-white">
      <nav class="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <span class="mr-auto text-lg font-bold">Nyílt nap</span>
        <template v-if="auth.token">
          <RouterLink to="/" class="hover:text-blue-700" exact-active-class="font-semibold text-blue-700">Órák</RouterLink>
          <RouterLink v-if="!isAdmin" to="/schedule" class="hover:text-blue-700" active-class="font-semibold text-blue-700">Órarendem</RouterLink>
          <RouterLink v-if="isAdmin" to="/admin" class="hover:text-blue-700" active-class="font-semibold text-blue-700">Új óra</RouterLink>
          <button type="button" class="text-slate-500 hover:text-red-700" @click="logout">Kilépés</button>
        </template>
        <template v-else>
          <RouterLink to="/login" class="hover:text-blue-700" active-class="font-semibold text-blue-700">Belépés</RouterLink>
          <RouterLink to="/register" class="hover:text-blue-700" active-class="font-semibold text-blue-700">Regisztráció</RouterLink>
        </template>
      </nav>
    </header>

    <main class="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
      <RouterView />
    </main>

    <footer class="px-4 py-4 text-center text-sm text-slate-500">
      Siófoki SZC Mathiász János Technikum, Gimnázium és Kollégium &copy; 2026.
    </footer>
  </div>
</template>
