<script setup>

</script>

<script>
name: "Admin"
export default {
    data() {
        return {
            apiUrl: "http://localhost:3000/api/admin",
            roles: [],
            rolesLoading: false,
            rolesError: "",
        }
    },
    computed: {
        selectableRoles() {
      return this.roles.filter((r) => r.role.toLowerCase() !== "admin");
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
        }
    },
    mounted() {
        this.loadRoles();
    },


}
</script>

<template>
    <div class="flex flex-col items-center flex-wrap justify-center bg-gray-100 font-sans text-justify justify-between gap-10">
        <div
            class="bg-white rounded-lg p-4 border-2 border-gray-200 lg:w-310 md:w-80 w-80 flex flex-col flex-wrap h-80">
            asd
        </div>

        <div
            class="bg-white rounded-lg p-4 border-2 border-gray-200 lg:w-150 md:w-80 w-80 flex flex-col flex-wrap lg:h-100 md:h-120 h-120 mb-10">
            <h2 class="text-center text-4xl p-4 lg:w-150 md:w-70 w-70">Új Óra felvétele</h2>

            <div class="flex justify-between lg:w-35 md:w-28 w-28 p-1">
                <label for="tantargy">Tantárgy:</label>
                <select name="tantargy" id="tantargy" required>
                    <option value="" disabled>
                        {{ rolesLoading ? "Betöltés..." : "Válassz Tantárgyat" }}
                    </option>
                    <option v-for="role in selectableRoles" :key="role.id" :value="role.id">
                        {{ role.role }}
                    </option>
                </select class="bg-gray-200 rounded-lg text-gray-800 border-2 border-gray-300">
            </div>

            <div class="flex justify-between lg:w-80 md:w-72 w-72 p-1">
                <label for="tanar">Tanár neve:</label>
                <input type="text" id="tanar" name="tanar"
                    class="bg-white rounded-lg text-gray-800 border-2 border-gray-200 lg:w-55 md:w-45 w-45" required
                    placeholder="VáradiFinalBoss" maxlength="255">
            </div>

            <div class="flex justify-between lg:w-35 md:w-28 w-28 p-1">
                <label for="terem">Terem:</label>
                <select name="terem" id="terem" required>

                </select class="bg-gray-200 rounded-lg text-gray-800 border-2 border-gray-300">
            </div>

            <div class="flex justify-between lg:w-80 md:w-72 w-72 p-1">
                <label for="lessonstart">Óra kezdete:</label>
                <input type="datetime-local" id="lessonstart"
                    class="bg-white rounded-lg text-gray-800 border-2 border-gray-200 lg:w-35 md:w-35 w-35"
                    name="lessonstart" required placeholder="VáradiFinalBoss" maxlength="255">
            </div>


            <div class="flex justify-between lg:w-55 md:w-55 w-55 p-1">
                <label for="kapacitas">Terem Kapacitása:</label>
                <input type="number" id="kapacitas" name="kapacitas" placeholder="67" min="10" max="100" required>
            </div>

            <div v-if="rolesError" class="error text-red-600 p-2 flex justify-between lg:w-115 md:w-50 w-50"
                role="alert">
                <div class="lg:w-80 w-75">
                    <span>{{ rolesError }}</span>
                </div>
                <div class="lg:mt-3 md:ml-7 ml-7 mt-10">
                    <button type="button" @click="loadRoles" class="bg-red-600 rounded-lg p-1 text-white 
        hover:bg-red-900 focus:outline-none focus:ring-2 focus:ring-opacity-50">Újrapróbálás</button>
                </div>
            </div>

            <button type="submit"
                class="bg-blue-600 rounded-lg p-1 text-white 
        hover:bg-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-800 focus:ring-opacity-50 lg:w-30 md:w-30 w-30">Felvétel</button>
        </div>
    </div>
</template>