---
title: "Resume ve undo"
description: "Yarıda kalan bir release kaldığı adımdan devam ettirilebilir, son release shipeasy undo ile geri alınabilir."
---

Bir release'in birkaç adımı vardır ve her biri düşebilir: publish tek kullanımlık şifre ister, bir hook bozulur, ağ kopar. Çoğu araç seni bu durumda yarım bırakır; örneğin tag push edilmiş ama paket yayınlanmamıştır. shipeasy her adımı kaydeder, böylece devam edebilir ya da geri dönebilirsin.

## Nasıl çalışır

Her adım (`bump`, `afterBump`, `commit`, `tag`, `push`, `publish`, `github`, `afterRelease`) bittiğinde `.git/shipeasy/` içindeki küçük bir journal dosyasına yazılır. Journal `.git` içinde olduğu için asla commitlenmez ve çalışma ağacını kirletmez. `beforeBump` hook'ları hiçbir şey değiştirmez; orada bir hata olursa journal oluşmaz.

Bir release bitmediği sürece yenisini başlatmak ipucuyla birlikte reddedilir; iki release asla birbirine karışmaz.

## Resume

```sh
shipeasy --resume
```

Düşen adımdan devam eder, bitmiş her şeyi atlar: ikinci bir commit, tekrar eden tag yok, sürüm aynı kalır. Önce sebebi düzelt (npm'e giriş yap, hook'u onar), sonra devam et.

## Undo

```sh
shipeasy undo --dry-run   # nelerin geri alınacağını göster
shipeasy undo             # onay ister
shipeasy undo --deprecate # sürümü npm'de de deprecate et
```

`undo`, yarım kalmış release üzerinde de, bitmiş son release üzerinde de çalışır. Yaptığı iş, release'in nereye kadar geldiğine bağlıdır:

| Release şuraya kadar geldi | `undo` ne yapar |
| --- | --- |
| dosyalar yazıldı, commit yok | dosyaları geri yükler, oluşturduğu changelog'u siler |
| commit ve tag var, push yok | tag'i siler, release commit'ini düşürür |
| push edildi | uzak ve yerel tag'i siler, commit'i yeni bir commit ile **revert** eder; geçmiş asla yeniden yazılmaz |
| npm'e yayınlandı | 72 saatten sonra hiçbir şey silinemez; not yazar ya da `--deprecate` ile sürümü deprecate eder |
| crates.io, PyPI veya Maven'a yayınlandı | sürüm orada kalır; ne yapabileceğini yazar |

Çalışma ağacı kirliyse veya release'ten sonra başka commit atıldıysa reddeder. GitHub release'i ve Go modül proxy'sinin zaten sunduğu bir sürüm silinmez; shipeasy bunu sana söyler.

:::note[Monorepo]
Journal tek bir paket klasörüne aittir. `--resume` ve `undo` komutlarını `--workspaces` olmadan, paketin klasöründe çalıştır.
:::
