<script setup lang="ts">
import { ref, reactive, computed } from 'vue';
import * as z from 'zod';
import { toast } from 'vue-sonner';
import { ArrowLeft } from 'lucide-vue-next';
import { Badge } from '~/components/ui/badge';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { Label } from '~/components/ui/label';
import { Alert, AlertDescription } from '~/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '~/components/ui/dialog';
import { extractMessage } from '~/utils/api-error';
import type { AdminUser } from '~/composables/useAdmin';

const route = useRoute();
const id = route.params.id as string;

const { getUser, updateUser, resetPassword, deactivateUser, activateUser } = useAdmin();
const auth = useAuth();

const { data: user, refresh } = await useAsyncData<AdminUser>(
  `admin-user-${id}`,
  () => getUser(id),
);

if (!user.value) throw createError({ statusCode: 404, statusMessage: 'Usuario no encontrado' });

const isSelf = computed(() => auth.user.value?.id === id);

function initials(u: AdminUser) {
  return `${u.firstName.charAt(0)}${u.lastName.charAt(0)}`.toUpperCase();
}

// ---- Form edición ----
const schema = z.object({
  email: z.string().email({ message: 'Email inválido.' }),
  firstName: z.string().min(1, { message: 'Obligatorio.' }).max(100),
  lastName: z.string().min(1, { message: 'Obligatorio.' }).max(100),
  phone: z.string().max(30).optional(),
  role: z.enum(['USER', 'ADMIN']),
});

const form = reactive({
  email: user.value.email,
  firstName: user.value.firstName,
  lastName: user.value.lastName,
  phone: user.value.phone ?? '',
  role: user.value.role,
});

const formErrors = reactive<{
  email?: string; firstName?: string; lastName?: string; phone?: string; _global?: string;
}>({});
const saving = ref(false);

function clearFormErrors() {
  formErrors.email = formErrors.firstName = formErrors.lastName = formErrors.phone = formErrors._global = undefined;
}

async function onSave() {
  clearFormErrors();
  const result = schema.safeParse({ ...form, phone: form.phone.trim() || undefined });
  if (!result.success) {
    for (const issue of result.error.issues) {
      const field = issue.path[0] as keyof typeof formErrors;
      if (field && !formErrors[field]) formErrors[field] = issue.message;
    }
    return;
  }
  saving.value = true;
  try {
    const updated = await updateUser(id, {
      ...result.data,
      phone: result.data.phone ?? null,
    });
    Object.assign(form, { email: updated.email, firstName: updated.firstName, lastName: updated.lastName, phone: updated.phone ?? '', role: updated.role });
    await refresh();
    toast.success('Cambios guardados.');
  } catch (err: unknown) {
    if ((err as { statusCode?: number }).statusCode === 409) {
      formErrors.email = 'Ya existe un usuario con ese email.';
    } else {
      formErrors._global = extractMessage(err, 'No se pudo guardar.');
    }
  } finally {
    saving.value = false;
  }
}

// ---- Resetear contraseña ----
const resetDialogOpen = ref(false);
const resetting = ref(false);

async function confirmReset() {
  resetting.value = true;
  try {
    const res = await resetPassword(id);
    resetDialogOpen.value = false;
    toast.success(res.message);
  } catch (err: unknown) {
    toast.error(extractMessage(err, 'No se pudo resetear la contraseña.'));
  } finally {
    resetting.value = false;
  }
}

// ---- Desactivar / Reactivar ----
const deactivateDialogOpen = ref(false);
const activateDialogOpen = ref(false);
const actioning = ref(false);

async function confirmDeactivate() {
  actioning.value = true;
  try {
    const res = await deactivateUser(id);
    deactivateDialogOpen.value = false;
    await refresh();
    toast.success(`Usuario desactivado. ${res.cancelledBookingsCount} reservas futuras canceladas.`);
  } catch (err: unknown) {
    toast.error(extractMessage(err, 'No se pudo desactivar el usuario.'));
  } finally {
    actioning.value = false;
  }
}

async function confirmActivate() {
  actioning.value = true;
  try {
    await activateUser(id);
    activateDialogOpen.value = false;
    await refresh();
    toast.success('Usuario reactivado. Ya puede iniciar sesión.');
  } catch (err: unknown) {
    toast.error(extractMessage(err, 'No se pudo reactivar el usuario.'));
  } finally {
    actioning.value = false;
  }
}
</script>

<template>
  <main v-if="user" class="mx-auto max-w-xl px-4 py-6">
    <!-- Back -->
    <NuxtLink
      to="/admin/usuarios"
      class="mb-5 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft class="size-4" />
      Usuarios
    </NuxtLink>

    <!-- Header usuario -->
    <div class="mb-6 flex items-start gap-4">
      <span
        class="flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary"
      >
        {{ initials(user) }}
      </span>
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <h1 class="text-lg font-semibold">{{ user.firstName }} {{ user.lastName }}</h1>
          <Badge v-if="user.role === 'ADMIN'" variant="secondary">ADMIN</Badge>
          <Badge v-if="!user.active" variant="destructive">DESACTIVADO</Badge>
        </div>
        <p class="text-sm text-muted-foreground">{{ user.email }}</p>
        <p class="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
          <span v-if="user.active" class="inline-block size-1.5 rounded-full bg-green-500" />
          {{ user.active ? 'Activo' : 'Desactivado' }}
          · Creado {{ new Date(user.createdAt).toLocaleDateString('es-ES') }}
        </p>
      </div>
    </div>

    <!-- Card datos -->
    <div class="mb-4 rounded-xl border border-border bg-card p-5">
      <h2 class="mb-4 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Datos</h2>
      <form class="space-y-4" novalidate @submit.prevent="onSave">
        <Alert v-if="formErrors._global" variant="destructive">
          <AlertDescription>{{ formErrors._global }}</AlertDescription>
        </Alert>
        <div class="space-y-1.5">
          <Label for="ud-email">Email</Label>
          <Input id="ud-email" v-model="form.email" type="email" />
          <p v-if="formErrors.email" class="text-xs text-destructive">{{ formErrors.email }}</p>
        </div>
        <div class="space-y-1.5">
          <Label for="ud-first">Nombre</Label>
          <Input id="ud-first" v-model="form.firstName" type="text" />
          <p v-if="formErrors.firstName" class="text-xs text-destructive">{{ formErrors.firstName }}</p>
        </div>
        <div class="space-y-1.5">
          <Label for="ud-last">Apellidos</Label>
          <Input id="ud-last" v-model="form.lastName" type="text" />
          <p v-if="formErrors.lastName" class="text-xs text-destructive">{{ formErrors.lastName }}</p>
        </div>
        <div class="space-y-1.5">
          <Label for="ud-phone">Teléfono (opcional)</Label>
          <Input id="ud-phone" v-model="form.phone" type="tel" placeholder="+34 600 000 000" />
        </div>
        <div class="space-y-1.5">
          <Label for="ud-role">Rol</Label>
          <select
            id="ud-role"
            v-model="form.role"
            class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="USER">Usuario</option>
            <option value="ADMIN">Administrador</option>
          </select>
        </div>
        <Button type="submit" :disabled="saving">
          <span v-if="saving">Guardando…</span>
          <span v-else>Guardar cambios</span>
        </Button>
      </form>
    </div>

    <!-- Card acciones -->
    <div class="rounded-xl border border-border bg-card p-5">
      <h2 class="mb-4 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Acciones</h2>
      <div class="flex flex-col gap-3">
        <Button variant="outline" class="w-full" @click="resetDialogOpen = true">
          Resetear contraseña
        </Button>
        <Button
          v-if="user.active"
          variant="destructive"
          class="w-full"
          :disabled="isSelf"
          :title="isSelf ? 'No puedes desactivar tu propia cuenta' : undefined"
          @click="deactivateDialogOpen = true"
        >
          Desactivar usuario
        </Button>
        <Button
          v-else
          variant="default"
          class="w-full"
          @click="activateDialogOpen = true"
        >
          Reactivar usuario
        </Button>
      </div>
    </div>
  </main>

  <!-- Dialog resetear contraseña -->
  <Dialog v-model:open="resetDialogOpen">
    <DialogContent>
      <DialogHeader>
        <DialogTitle>¿Resetear contraseña?</DialogTitle>
        <DialogDescription>
          Se generará una nueva contraseña para {{ user?.firstName }} y se le enviará por email.
          Su contraseña actual dejará de funcionar.
        </DialogDescription>
      </DialogHeader>
      <DialogFooter class="grid grid-cols-2 gap-2">
        <Button variant="outline" @click="resetDialogOpen = false">Cancelar</Button>
        <Button variant="destructive" :disabled="resetting" @click="confirmReset">
          {{ resetting ? 'Reseteando…' : 'Resetear' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>

  <!-- Dialog desactivar -->
  <Dialog v-model:open="deactivateDialogOpen">
    <DialogContent>
      <DialogHeader>
        <DialogTitle>¿Desactivar usuario?</DialogTitle>
        <DialogDescription>
          Esto cancelará todas las reservas futuras de {{ user?.firstName }} y le impedirá iniciar sesión.
        </DialogDescription>
      </DialogHeader>
      <DialogFooter class="grid grid-cols-2 gap-2">
        <Button variant="outline" @click="deactivateDialogOpen = false">Volver</Button>
        <Button variant="destructive" :disabled="actioning" @click="confirmDeactivate">
          {{ actioning ? 'Desactivando…' : 'Desactivar usuario' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>

  <!-- Dialog reactivar -->
  <Dialog v-model:open="activateDialogOpen">
    <DialogContent>
      <DialogHeader>
        <DialogTitle>¿Reactivar usuario?</DialogTitle>
        <DialogDescription>
          {{ user?.firstName }} podrá volver a iniciar sesión.
        </DialogDescription>
      </DialogHeader>
      <DialogFooter class="grid grid-cols-2 gap-2">
        <Button variant="outline" @click="activateDialogOpen = false">Cancelar</Button>
        <Button :disabled="actioning" @click="confirmActivate">
          {{ actioning ? 'Reactivando…' : 'Reactivar' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
