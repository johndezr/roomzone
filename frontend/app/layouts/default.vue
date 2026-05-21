<script setup lang="ts">
import { computed } from 'vue';
import { Toaster } from '~/components/ui/sonner';

const auth = useAuth();

const initials = computed(() => {
  const u = auth.user.value;
  if (!u) return '';
  return `${u.firstName.charAt(0)}${u.lastName.charAt(0)}`.toUpperCase();
});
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
            v-if="auth.isAdmin.value"
            to="/admin"
            class="text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            Admin
          </NuxtLink>
          <NuxtLink
            v-if="auth.user.value"
            to="/perfil"
            class="flex size-8 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary"
            :aria-label="`Perfil de ${auth.user.value.firstName}`"
          >
            {{ initials }}
          </NuxtLink>
        </div>
      </div>
    </header>

    <slot />

    <Toaster position="top-center" rich-colors />
  </div>
</template>
