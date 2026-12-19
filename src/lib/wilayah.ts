import data from "@/data/wilayah.json";

/** 38 provinsi & 514 kabupaten/kota. Sumber: wilayah.id (disimpan statis agar tidak bergantung API luar). */
export const wilayah: { name: string; regencies: string[] }[] = data;

export const regenciesOf = (province: string) => wilayah.find((p) => p.name === province)?.regencies ?? [];
