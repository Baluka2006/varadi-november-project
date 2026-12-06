import { reactive } from "vue";

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem("auth")) || {};
  } catch {
    return {};
  }
}

const saved = readSaved();

export const auth = reactive({
  token: saved.token || null,
  user: saved.user || null,
});

export function saveAuth({ token, user }) {
  auth.token = token;
  auth.user = user;
  localStorage.setItem("auth", JSON.stringify({ token, user }));
}

export function clearAuth() {
  auth.token = null;
  auth.user = null;
  localStorage.removeItem("auth");
}
