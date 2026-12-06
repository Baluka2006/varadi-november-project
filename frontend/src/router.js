import { createRouter, createWebHistory } from "vue-router";
import { auth } from "./auth";
import LoginView from "./views/LoginView.vue";
import RegisterView from "./views/RegisterView.vue";
import LessonsView from "./views/LessonsView.vue";
import MyScheduleView from "./views/MyScheduleView.vue";
import AdminView from "./views/AdminView.vue";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", component: LessonsView, meta: { requiresAuth: true } },
    {
      path: "/schedule",
      component: MyScheduleView,
      meta: { requiresAuth: true },
    },
    {
      path: "/admin",
      component: AdminView,
      meta: { requiresAuth: true, admin: true },
    },
    { path: "/login", component: LoginView, meta: { guestOnly: true } },
    { path: "/register", component: RegisterView, meta: { guestOnly: true } },
    { path: "/:pathMatch(.*)*", redirect: "/" },
  ],
});

// Ez csak a felületet védi, a valódi jogosultságot a backend ellenőrzi
router.beforeEach((to) => {
  if (to.meta.requiresAuth && !auth.token) return "/login";
  if (to.meta.guestOnly && auth.token) return "/";
  if (to.meta.admin && auth.user?.role !== "Admin") return "/";
});

export default router;
