# Demo F · Horizontal scaling (ผู้สอนรัน ~12 นาที)

รันบน**เครื่องผู้สอน**ที่มี Docker Desktop · ไม่ใช่ใน Codespaces · คำสั่งทั้งหมดรันจาก root ของ repo ด้วย bash (Git Bash บน Windows ก็ได้)

ตั้งตัวย่อไว้ก่อน จะได้พิมพ์สั้นลง:

```bash
dc() { docker compose -f demo/scaling/compose.yaml "$@"; }
# เปลี่ยนจำนวน API แล้ว restart load balancer (nginx หา IP ของ api แค่ตอนเริ่ม)
scale() { dc up -d --scale api="$1" && dc restart lb; }
```

## เตรียมก่อนสอน (ครั้งเดียว ~3 นาที)

```bash
dc up -d --build --scale api=3
dc exec api pnpm db:setup
```

คำสั่งที่สองสร้างตารางและ seed ข้อมูล (รันใน instance ใดก็ได้ เพราะทุกตัวใช้ DB เดียวกัน)

## 1. load balancer กระจายงาน (2 นาที)

```bash
for i in 1 2 3 4 5 6; do curl -s localhost:8080/whoami; echo; done
```

`instance` วนไปทีละตัว (สไลด์ "แอนิเมชัน: load balancer กระจายงาน")

## 2. session ใน memory หลุด (4 นาที)

```bash
curl -s -c /tmp/jar -X POST localhost:8080/session/login -H 'content-type: application/json' -d '{"userId": 7}'; echo
for i in 1 2 3; do curl -s -b /tmp/jar localhost:8080/session/me; echo; done
```

login ที่ instance หนึ่ง แต่ request ที่ไปตก instance อื่นได้ 401 เพราะ instance นั้นไม่รู้จัก session (สไลด์ "เก็บ session ไว้ใน memory ของ server")

ย้าย session ไปเก็บใน Redis:

```bash
SESSION_STORE=redis dc up -d --scale api=3 && dc restart lb
```

รันสองคำสั่ง curl ข้างบนซ้ำ → ทุก instance ตอบ 200

## 3. เพิ่ม instance ช่วยงานที่ใช้ CPU ของ API (3 นาที)

```bash
scale 1
pnpm dlx autocannon -c 20 -d 10 localhost:8080/cpu
scale 3
pnpm dlx autocannon -c 20 -d 10 localhost:8080/cpu
```

เทียบ `Req/Sec` · 3 instance รับได้ประมาณ 2–3 เท่า (แต่ละ instance จำกัดไว้ 1 CPU · เครื่องทดสอบได้ 95 → 235 req/s)

## 4. แต่คอขวดมักอยู่ที่ DB (3 นาที)

endpoint ของ lab A ที่ยังไม่มี index: ทุก request ทำ Seq Scan ที่ DB

```bash
scale 1
pnpm dlx autocannon -c 20 -d 10 localhost:8080/users/123/orders
scale 3
pnpm dlx autocannon -c 20 -d 10 localhost:8080/users/123/orders
```

`Req/Sec` แทบไม่เพิ่ม (เครื่องทดสอบได้ 8 → 7 req/s) · เปิด `docker stats` ในอีก terminal ระหว่างยิง จะเห็นว่า postgres ทำงานหนัก ส่วน api แทบว่าง (สไลด์ "อย่าเพิ่ง scale: คอขวดมักอยู่ที่ DB") · แก้ที่ DB (index) ได้ผลมากกว่าเพิ่ม server

## เก็บของ

```bash
dc down -v
```
