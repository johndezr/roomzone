<script setup lang="ts">
import { ref } from 'vue';
import { toast } from 'vue-sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import ProfileDataForm from '~/components/forms/ProfileDataForm.vue';
import ChangePasswordForm from '~/components/forms/ChangePasswordForm.vue';
import { extractMessage } from '~/utils/api-error';

interface AuthUser {
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
}

const auth = useAuth();
const { request } = useApi();

const profileLoading = ref(false);
const profileError = ref<string | null>(null);
const passwordLoading = ref(false);
const passwordError = ref<string | null>(null);

async function handleProfileSubmit(payload: {
  firstName: string;
  lastName: string;
  phone: string | null;
}) {
  profileLoading.value = true;
  profileError.value = null;
  try {
    const res = await request<{ user: AuthUser & { id: string; role: 'ADMIN' | 'USER'; passwordChangedAt: string | null } }>(
      '/me',
      { method: 'PATCH', body: payload },
    );
    auth.setUser(res.user);
    toast.success('Datos guardados correctamente.');
  } catch (err) {
    profileError.value = extractMessage(err, 'No se pudieron guardar los datos.');
  } finally {
    profileLoading.value = false;
  }
}

async function handlePasswordSubmit(payload: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}) {
  passwordLoading.value = true;
  passwordError.value = null;
  try {
    await request('/me/password', { method: 'POST', body: payload });
    // Tras cambiar la contraseña cerramos sesión y mandamos a login.
    await auth.logout('/login?passwordChanged=1');
  } catch (err) {
    passwordError.value = extractMessage(err, 'No se pudo cambiar la contraseña.');
  } finally {
    passwordLoading.value = false;
  }
}
</script>

<template>
  <main class="mx-auto max-w-2xl px-4 py-6">
    <h1 class="mb-6 text-2xl font-semibold tracking-tight">Perfil</h1>

    <div v-if="auth.user.value" class="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Datos personales</CardTitle>
        </CardHeader>
        <CardContent>
          <ProfileDataForm
            :email="auth.user.value.email"
            :initial-first-name="auth.user.value.firstName"
            :initial-last-name="auth.user.value.lastName"
            :initial-phone="auth.user.value.phone"
            :loading="profileLoading"
            :error="profileError"
            @submit="handleProfileSubmit"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Seguridad</CardTitle>
          <CardDescription>Cambia tu contraseña periódicamente.</CardDescription>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm
            :loading="passwordLoading"
            :error="passwordError"
            @submit="handlePasswordSubmit"
          />
        </CardContent>
      </Card>
    </div>
  </main>
</template>
