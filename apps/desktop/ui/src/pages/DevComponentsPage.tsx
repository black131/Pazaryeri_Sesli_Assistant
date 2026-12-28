import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { NumberInput } from "@/components/ui/NumberInput";
import { Select } from "@/components/ui/Select";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { formatDateTime, formatMoney, formatRemainingTime } from "@/lib/format";
import { t } from "@/lib/i18n";

interface SampleProduct {
  id: string;
  name: string;
  barcode: string;
  price: string;
  profit: string;
  status: "normal" | "zarar" | "eksik";
}

const SAMPLE_ROWS: SampleProduct[] = [
  { id: "1", name: "Pamuklu Nevresim Takımı", barcode: "8690001001", price: "1234.56", profit: "184.20", status: "normal" },
  { id: "2", name: "Bambu Havlu Seti (4'lü)", barcode: "8690001002", price: "450.00", profit: "-18.50", status: "zarar" },
  { id: "3", name: "Çift Kişilik Alez", barcode: "8690001003", price: "320.00", profit: "0.00", status: "eksik" },
  { id: "4", name: "Yün Yastık 50x70", barcode: "8690001004", price: "589.90", profit: "92.15", status: "normal" },
  { id: "5", name: "Koltuk Örtüsü", barcode: "8690001005", price: "699.00", profit: "110.40", status: "normal" },
  { id: "6", name: "Mutfak Masa Örtüsü", barcode: "8690001006", price: "249.50", profit: "34.10", status: "normal" },
];

const COLUMNS: ColumnDef<SampleProduct>[] = [
  { key: "name", header: "Ürün", sortable: true },
  { key: "barcode", header: "Barkod", sortable: true },
  { key: "price", header: "Satış Fiyatı", align: "right", sortable: true, render: (r) => formatMoney(r.price) },
  { key: "profit", header: "Birim Kâr", align: "right", sortable: true, render: (r) => formatMoney(r.profit) },
  {
    key: "status",
    header: "Durum",
    render: (r) =>
      r.status === "normal" ? (
        <Badge variant="success">Normal</Badge>
      ) : r.status === "zarar" ? (
        <Badge variant="danger">Zarar</Badge>
      ) : (
        <Badge variant="warning">Maliyet eksik</Badge>
      ),
  },
];

export function DevComponentsPage() {
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [checked, setChecked] = useState(true);
  const futureIso = new Date(Date.now() + 3 * 60 * 60 * 1000 + 5 * 60 * 1000).toISOString();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t("components.title")}</h1>
        <p className="mt-1 text-sm text-slate-600">{t("components.subtitle")}</p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">{t("components.buttons")}</h2>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
          <Button loading>Loading</Button>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">{t("components.inputs")}</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <FormField label="Metin Alanı" hint="Yardımcı açıklama">
            <Input placeholder="Örnek metin..." />
          </FormField>
          <FormField label="Sayı Alanı" error="Örnek hata mesajı">
            <NumberInput defaultValue="125.50" />
          </FormField>
          <FormField label="Seçim Kutusu">
            <Select
              options={[
                { value: "tr", label: "Trendyol" },
                { value: "hb", label: "Hepsiburada (yakında)", disabled: true },
              ]}
            />
          </FormField>
        </div>
        <Checkbox
          label="Örnek onay kutusu"
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
        />
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">{t("components.badges")}</h2>
        <div className="flex flex-wrap gap-2">
          <Badge variant="default">Varsayılan</Badge>
          <Badge variant="success">Tamamlandı</Badge>
          <Badge variant="warning">Dikkat</Badge>
          <Badge variant="danger">Zarar</Badge>
          <Badge variant="muted">Taslak</Badge>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-2 text-sm">
        <h2 className="text-sm font-semibold text-slate-900">{t("components.formatters")}</h2>
        <p>Para: <strong>{formatMoney("1234.56")}</strong> / <strong>{formatMoney("-45.5")}</strong></p>
        <p>Tarih-Saat: <strong>{formatDateTime("2026-12-17T14:30:00")}</strong></p>
        <p>Kalan Süre: <strong>{formatRemainingTime(futureIso)}</strong></p>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">{t("components.modalAndToast")}</h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setModalOpen(true)}>
            {t("components.openModal")}
          </Button>
          <Button onClick={() => showToast(t("components.toastSample"), "success")}>
            {t("components.triggerToast")}
          </Button>
        </div>
        <Modal
          open={modalOpen}
          title={t("components.openModal")}
          onClose={() => setModalOpen(false)}
          footer={<Button onClick={() => setModalOpen(false)}>{t("common.close")}</Button>}
        >
          Örnek modal içeriği.
        </Modal>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">{t("components.table")}</h2>
        <DataTable data={SAMPLE_ROWS} columns={COLUMNS} pageSize={4} />
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <LoadingState />
        <EmptyState title={t("common.noResults")} />
        <ErrorState onRetry={() => showToast("Yeniden denendi", "info")} />
      </section>
    </div>
  );
}
