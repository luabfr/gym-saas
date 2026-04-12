"use client";

import { useMemo, useState } from "react";
import type { Socio } from "./page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Plan = {
  id: string;
  name: string;
  base_price: number | null;
  price: number | null;
  billing_period: string;
  max_people: number | null;
};

type Activity = {
  id: string;
  name: string;
  price: number;
};

type Props = {
  socios: Socio[];
  plans: Plan[];
  activities: Activity[];
  onCreateSocio: (formData: FormData) => Promise<void>;
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-AR").format(value);
}

export default function SociosClient({
  socios,
  plans,
  activities,
  onCreateSocio,
}: Props) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "al_dia" | "debe"
  >("all");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return socios.filter((socio) => {
      if (statusFilter !== "all" && socio.payment_status !== statusFilter) {
        return false;
      }
      if (!query) return true;
      return (
        socio.name.toLowerCase().includes(query) ||
        socio.dni.toLowerCase().includes(query) ||
        (socio.phone ?? "").toLowerCase().includes(query)
      );
    });
  }, [search, socios, statusFilter]);

  return (
    <main className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">Socios</h1>
          <p className="text-sm text-muted-foreground">
            Listado general de socios activos.
          </p>
        </div>
        <Button onClick={() => setOpen(true)}>Nuevo socio</Button>
      </div>

      <Card>
        <CardHeader className="gap-3">
          <CardTitle>Listado</CardTitle>
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <Input
              placeholder="Buscar por nombre, DNI o teléfono..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <div className="flex items-center gap-2">
              <Button
                variant={statusFilter === "all" ? "default" : "outline"}
                onClick={() => setStatusFilter("all")}
                type="button"
              >
                Todos
              </Button>
              <Button
                variant={statusFilter === "al_dia" ? "default" : "outline"}
                onClick={() => setStatusFilter("al_dia")}
                type="button"
              >
                Al día
              </Button>
              <Button
                variant={statusFilter === "debe" ? "default" : "outline"}
                onClick={() => setStatusFilter("debe")}
                type="button"
              >
                Debe
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>DNI</TableHead>
                <TableHead>Teléfono</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Alta</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((socio) => (
                <TableRow key={socio.id}>
                  <TableCell className="font-medium">{socio.name}</TableCell>
                  <TableCell>{socio.dni}</TableCell>
                  <TableCell>{socio.phone ?? "—"}</TableCell>
                  <TableCell>
                    {socio.payment_status === "al_dia" ? "Al día" : "Debe"}
                  </TableCell>
                  <TableCell>
                    {new Date(socio.created_at).toLocaleDateString("es-AR")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuevo socio</DialogTitle>
          </DialogHeader>

          <form
            action={async (formData) => {
              try {
                setLoading(true);
                await onCreateSocio(formData);
                setOpen(false);
              } finally {
                setLoading(false);
              }
            }}
            className="space-y-4"
          >
            <div>
              <label className="text-sm">Nombre</label>
              <Input name="name" placeholder="Nombre completo" required />
            </div>
            <div>
              <label className="text-sm">DNI</label>
              <Input name="dni" placeholder="DNI" required />
            </div>
            <div>
              <label className="text-sm">Teléfono</label>
              <Input name="phone" placeholder="Teléfono" />
            </div>

            <div>
              <label className="text-sm">Planes</label>
              <select
                name="plan_ids"
                className="w-full border px-2 py-2 rounded h-32"
                multiple
                required
              >
                {plans.map((plan) => {
                  const price = Number(plan.base_price ?? plan.price ?? 0);
                  return (
                    <option key={plan.id} value={plan.id}>
                      {plan.name} — ${formatCurrency(price)}
                    </option>
                  );
                })}
              </select>
              <p className="text-xs text-muted-foreground mt-1">
                Podés seleccionar varios planes activos.
              </p>
            </div>

            <div>
              <label className="text-sm">Actividades</label>
              <select
                name="activity_ids"
                className="w-full border px-2 py-2 rounded h-32"
                multiple
              >
                {activities.map((activity) => (
                  <option key={activity.id} value={activity.id}>
                    {activity.name} — ${formatCurrency(activity.price)}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground mt-1">
                Opcional: actividades adicionales para el socio.
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                Cancelar
              </Button>
              <Button disabled={loading}>
                {loading ? "Guardando..." : "Crear socio"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
