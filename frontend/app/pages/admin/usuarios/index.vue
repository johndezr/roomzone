<script setup lang="ts">
import { ref, computed } from 'vue';
import { MoreHorizontal } from 'lucide-vue-next';
import { Badge } from '~/components/ui/badge';
import { Button } from '~/components/ui/button';
import { Switch } from '~/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '~/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '~/components/ui/dropdown-menu';
import type { AdminUser } from '~/composables/useAdmin';

const { listUsers } = useAdmin();

const includeInactive = ref(false);

const { data: users, refresh } = await useAsyncData<AdminUser[]>(
  'admin-users',
  () => listUsers(includeInactive.value),
  { watch: [includeInactive] },
);

const activeCount = computed(() => users.value?.filter((u) => u.active).length ?? 0);
const inactiveCount = computed(() => users.value?.filter((u) => !u.active).length ?? 0);

function initials(u: AdminUser) {
  return `${u.firstName.charAt(0)}${u.lastName.charAt(0)}`.toUpperCase();
}
</script>

<template>
  <main class="mx-auto max-w-4xl px-4 py-6">
    <!-- Header -->
    <div class="mb-5 flex items-center justify-between">
      <div>
        <h1 class="text-xl font-semibold">Usuarios</h1>
        <p class="mt-0.5 text-sm text-muted-foreground">
          {{ activeCount }} activos<span v-if="includeInactive"> · {{ inactiveCount }} desactivado{{ inactiveCount !== 1 ? 's' : '' }}</span>
        </p>
      </div>
      <Button as-child size="sm" class="sm:hidden">
        <NuxtLink to="/admin/usuarios/nuevo">+ Nuevo</NuxtLink>
      </Button>
      <Button as-child class="hidden sm:inline-flex">
        <NuxtLink to="/admin/usuarios/nuevo">+ Nuevo usuario</NuxtLink>
      </Button>
    </div>

    <!-- Toggle desactivados -->
    <div class="mb-4 inline-flex items-center gap-2 rounded-lg bg-muted px-3 py-2">
      <Switch
        id="show-inactive"
        v-model:checked="includeInactive"
        @update:checked="() => refresh()"
      />
      <label for="show-inactive" class="cursor-pointer select-none text-sm">
        Mostrar desactivados
      </label>
    </div>

    <!-- Mobile: card rows -->
    <div class="flex flex-col gap-2 sm:hidden">
      <NuxtLink
        v-for="u in users"
        :key="u.id"
        :to="`/admin/usuarios/${u.id}`"
        class="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3"
        :class="{ 'opacity-70': !u.active }"
      >
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <span class="font-medium">{{ u.firstName }} {{ u.lastName }}</span>
            <Badge v-if="u.role === 'ADMIN'" variant="secondary" class="text-xs">ADMIN</Badge>
            <Badge v-if="!u.active" variant="destructive" class="text-xs">DESACTIVADO</Badge>
          </div>
          <p class="mt-0.5 truncate text-sm text-muted-foreground">{{ u.email }}</p>
          <div class="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <span
              v-if="u.active"
              class="inline-block size-1.5 rounded-full bg-green-500"
              aria-hidden="true"
            />
            <span>{{ u.active ? 'Activo' : 'Desactivado' }}</span>
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger as-child @click.prevent>
            <button
              type="button"
              class="ml-2 flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
              aria-label="Acciones"
            >
              <MoreHorizontal class="size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem disabled>Editar</DropdownMenuItem>
            <DropdownMenuItem disabled>Resetear contraseña</DropdownMenuItem>
            <DropdownMenuItem disabled class="text-destructive focus:text-destructive">
              Desactivar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </NuxtLink>
    </div>

    <!-- Desktop: tabla -->
    <div class="hidden sm:block">
      <Table>
        <TableHeader>
          <TableRow class="bg-muted/60">
            <TableHead class="text-xs font-semibold uppercase tracking-wide">Nombre</TableHead>
            <TableHead class="text-xs font-semibold uppercase tracking-wide">Email</TableHead>
            <TableHead class="text-xs font-semibold uppercase tracking-wide">Rol</TableHead>
            <TableHead class="text-xs font-semibold uppercase tracking-wide">Estado</TableHead>
            <TableHead class="w-12 text-xs font-semibold uppercase tracking-wide">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow
            v-for="u in users"
            :key="u.id"
            class="cursor-pointer"
            :class="{ 'opacity-70': !u.active }"
            @click="navigateTo(`/admin/usuarios/${u.id}`)"
          >
            <TableCell>
              <div class="flex items-center gap-2">
                <span
                  class="flex size-7 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary"
                  aria-hidden="true"
                >
                  {{ initials(u) }}
                </span>
                <span class="font-medium">{{ u.firstName }} {{ u.lastName }}</span>
              </div>
            </TableCell>
            <TableCell class="text-muted-foreground">{{ u.email }}</TableCell>
            <TableCell>
              <Badge v-if="u.role === 'ADMIN'" variant="secondary">ADMIN</Badge>
              <span v-else class="text-muted-foreground">—</span>
            </TableCell>
            <TableCell>
              <div class="flex items-center gap-1.5">
                <span
                  v-if="u.active"
                  class="inline-block size-1.5 rounded-full bg-green-500"
                  aria-hidden="true"
                />
                <Badge v-if="!u.active" variant="destructive" class="text-xs">DESACTIVADO</Badge>
                <span v-else class="text-sm">Activo</span>
              </div>
            </TableCell>
            <TableCell @click.stop>
              <DropdownMenu>
                <DropdownMenuTrigger as-child>
                  <button
                    type="button"
                    class="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
                    aria-label="Acciones"
                  >
                    <MoreHorizontal class="size-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem disabled>Editar</DropdownMenuItem>
                  <DropdownMenuItem disabled>Resetear contraseña</DropdownMenuItem>
                  <DropdownMenuItem disabled class="text-destructive focus:text-destructive">
                    Desactivar
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </main>
</template>
