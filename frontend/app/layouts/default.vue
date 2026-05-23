<script setup lang="ts">
import { computed } from 'vue';
import { User, LogOut } from 'lucide-vue-next';
import { Toaster } from '~/components/ui/sonner';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from '~/components/ui/dropdown-menu';

const auth = useAuth();

const initials = computed(() => {
  const u = auth.user.value;
  if (!u) return '';
  return `${u.firstName.charAt(0)}${u.lastName.charAt(0)}`.toUpperCase();
});

async function handleLogout() {
  await auth.logout();
}
</script>

<template>
  <div class="min-h-dvh bg-background">
    <header
      class="sticky top-0 z-10 h-14 border-b border-border bg-background/95 backdrop-blur"
    >
      <div class="mx-auto flex h-full max-w-2xl items-center justify-between px-4">
        <NuxtLink to="/" class="text-lg font-semibold tracking-tight">
          Roomzone
        </NuxtLink>

        <div class="flex items-center gap-3">
          <NuxtLink
            v-if="auth.user.value"
            to="/mis-reservas"
            class="text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            Mis reservas
          </NuxtLink>
          <template v-if="auth.isAdmin.value">
            <NuxtLink
              to="/admin"
              class="text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              Admin
            </NuxtLink>
            <NuxtLink
              to="/admin/calendario-cierres"
              class="text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              Cierres
            </NuxtLink>
          </template>

          <DropdownMenu v-if="auth.user.value">
            <DropdownMenuTrigger as-child>
              <button
                type="button"
                class="flex size-8 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
                :aria-label="`Cuenta de ${auth.user.value.firstName}`"
              >
                {{ initials }}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" class="w-56">
              <DropdownMenuLabel class="flex flex-col gap-0.5">
                <span class="font-medium">
                  {{ auth.user.value.firstName }} {{ auth.user.value.lastName }}
                </span>
                <span class="text-xs font-normal text-muted-foreground">
                  {{ auth.user.value.email }}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem as-child>
                <NuxtLink to="/perfil">
                  <User />
                  Perfil
                </NuxtLink>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                class="text-destructive focus:text-destructive"
                @select="handleLogout"
              >
                <LogOut class="text-destructive" />
                Cerrar sesión
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>

    <slot />

    <Toaster position="top-center" rich-colors />
  </div>
</template>
