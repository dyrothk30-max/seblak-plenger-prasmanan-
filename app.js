(() => {
 const $=id=>document.getElementById(id);
 const rupiah=n=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(n)||0);
 const ready=window.SUPABASE_URL&&window.SUPABASE_ANON_KEY&&!window.SUPABASE_URL.includes("PASTE_")&&!window.SUPABASE_ANON_KEY.includes("PASTE_");
 let db=null,toppings=[],chosenToppings=new Set(),chosenDrinks={},lastReceipt=null;
 const drinks=[
  {id:"teh-manis",name:"Teh Manis",variants:["Dingin","Panas"],icon:"🧋"},
  {id:"es-jeruk",name:"Es Jeruk",variants:["Dingin"],icon:"🍊"},
  {id:"kopi-hitam",name:"Kopi Hitam",variants:["Panas"],icon:"☕"},
  {id:"kopi-cappuccino",name:"Kopi Cappuccino",variants:["Dingin","Panas"],icon:"🥤"},
  {id:"milo",name:"Milo",variants:["Dingin","Panas"],icon:"🥛"}
 ];
 if(ready&&window.supabase) db=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY);
 function toast(s){const e=$("toast");e.textContent=s;e.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>e.classList.remove("show"),3500)}
 function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
 function renderToppings(){
  const g=$("toppingGrid");
  if(!toppings.length){g.innerHTML='<p class="empty">Topping belum tersedia.</p>';return}
  g.innerHTML=toppings.map(t=>`<label class="topping"><input type="checkbox" data-top="${esc(t.id)}" ${chosenToppings.has(String(t.id))?"checked":""}><span>${esc(t.name)}</span><small>${Number(t.price)>0?rupiah(t.price):"Harga menyusul"}</small></label>`).join("");
  g.querySelectorAll("[data-top]").forEach(x=>x.addEventListener("change",()=>{x.checked?chosenToppings.add(x.dataset.top):chosenToppings.delete(x.dataset.top);renderCart()}));
 }
 function renderDrinks(){
  $("drinkGrid").innerHTML=drinks.map(d=>`<article class="drink-card"><div class="drink-icon">${d.icon}</div><div class="drink-name">${d.name}</div><div class="drink-variants">${d.variants.map(v=>`<label><input type="checkbox" data-drink="${d.id}" data-variant="${v}" ${chosenDrinks[d.id+"-"+v]?"checked":""}><span>${v}</span></label>`).join("")}</div><small>Harga menyusul</small></article>`).join("");
  $("drinkGrid").querySelectorAll("[data-drink]").forEach(x=>x.addEventListener("change",()=>{const k=x.dataset.drink+"-"+x.dataset.variant;if(x.checked)chosenDrinks[k]=true;else delete chosenDrinks[k];renderCart()}));
 }
 function itemsNow(){
  const arr=[{id:"seblak-prasmanan",name:"Seblak Prasmanan",price:0,qty:1,type:"menu"}];
  toppings.filter(t=>chosenToppings.has(String(t.id))).forEach(t=>arr.push({id:t.id,name:t.name,price:Number(t.price)||0,qty:1,type:"topping"}));
  Object.keys(chosenDrinks).forEach(k=>{const [id,...v]=k.split("-");const d=drinks.find(x=>x.id===id);if(d)arr.push({id:k,name:d.name+" ("+v.join("-")+")",price:0,qty:1,type:"drink"})});
  return arr;
 }
 function renderCart(){
  const a=itemsNow();$("cartLines").innerHTML=a.length?a.map(x=>`<div class="cart-line"><span>${esc(x.name)}</span><span>${x.price?rupiah(x.price):"Menyusul"}</span></div>`).join(""):'<p class="empty">Pilih topping atau minuman terlebih dahulu.</p>';
  $("grandTotal").textContent="Harga dikonfirmasi penjual";$("submitOrder").disabled=!db;
 }
 async function loadCatalog(){
  if(!db){$("toppingGrid").innerHTML='<p class="empty">Konfigurasi Supabase belum benar.</p>';return}
  const {data,error}=await db.from("toppings").select("id,name,price").eq("is_available",true).order("id");
  if(error){console.error(error);$("toppingGrid").innerHTML='<p class="empty">Gagal memuat topping. Periksa izin tabel toppings.</p>';return}
  toppings=data||[];renderToppings();renderDrinks();renderCart();
 }
 function orderCode(){return "SPP-"+Date.now().toString().slice(-8)}
 function receiptText(r){
  return `SEBLAK PLENGER PRASMANAN\nPedasnya Bikin Nagih!\n--------------------------\nNo: ${r.code}\nTanggal: ${r.date}\nNama: ${r.name}\nWhatsApp: ${r.phone}\nAlamat: ${r.address}\n--------------------------\n${r.items.map(x=>x.name+" — "+(x.price?rupiah(x.price):"Harga menyusul")).join("\n")}\n--------------------------\nTOTAL: HARGA DIKONFIRMASI\nLevel pedas: ${r.spice}\nCatatan: ${r.notes||"-"}\nStatus: Menunggu konfirmasi\nTerima kasih sudah memesan!`;
 }
 function showReceipt(r){
  lastReceipt=r;
  $("receiptContent").innerHTML=`<div class="receipt-brand"><div class="receipt-logo">🌶️</div><h2>SEBLAK PLENGER</h2><b>PRASMANAN</b><p>Pedasnya Bikin Nagih!</p></div><div class="receipt-rule"></div><div class="receipt-meta"><span>No. Pesanan</span><b>${esc(r.code)}</b><span>Tanggal</span><b>${esc(r.date)}</b><span>Nama</span><b>${esc(r.name)}</b><span>WhatsApp</span><b>${esc(r.phone)}</b><span>Alamat</span><b>${esc(r.address)}</b></div><div class="receipt-rule"></div><h3>Rincian Pesanan</h3>${r.items.map(x=>`<div class="receipt-item"><span>${esc(x.name)}</span><b>${x.price?rupiah(x.price):"Harga menyusul"}</b></div>`).join("")}<div class="receipt-total"><span>Total sementara</span><b>Konfirmasi penjual</b></div><p class="receipt-status">🟠 Menunggu konfirmasi penjual</p><p class="receipt-thanks">Terima kasih sudah memesan! 🌶️</p>`;
  $("receiptModal").classList.add("open");$("receiptModal").setAttribute("aria-hidden","false");
 }
 function closeReceipt(){$("receiptModal").classList.remove("open");$("receiptModal").setAttribute("aria-hidden","true")}
 async function submitOrder(){
  if(!db)return toast("Supabase belum terhubung.");
  const name=$("customerName").value.trim(),phone=$("customerPhone").value.trim(),address=$("customerAddress").value.trim();
  if(!name||!phone||!address)return toast("Lengkapi nama, nomor WhatsApp, dan alamat.");
  const items=itemsNow(),code=orderCode(),date=new Date().toLocaleString("id-ID");
  const spice=$("spiceLevel").value,notes=$("orderNotes").value.trim();
  const payload={order_code:code,customer_name:name,phone,address,notes,spice_level:spice,items,subtotal:0,total:0,status:"pending"};
  const b=$("submitOrder");b.disabled=true;b.textContent="Menyimpan pesanan...";
  const {error}=await db.from("orders").insert(payload);
  b.disabled=false;b.innerHTML='Kirim Pesanan <span>↗</span>';
  if(error){console.error(error);return toast("Pesanan gagal disimpan: "+error.message)}
  showReceipt({code,date,name,phone,address,items,spice,notes});
 }
 async function adminLogin(){
  const {data,error}=await db.auth.signInWithPassword({email:$("adminEmail").value.trim(),password:$("adminPassword").value});
  if(error){$("adminNotice").textContent=error.message;return}
  const p=await db.from("profiles").select("role").eq("id",data.user.id).single();
  if(p.error||p.data?.role!=="admin"){await db.auth.signOut();$("adminNotice").textContent="Akun belum memiliki role admin.";return}
  $("adminLogin").hidden=true;$("adminPanel").hidden=false;await loadAdminOrders();
 }
 async function loadAdminOrders(){
  const a=$("adminOrders");a.textContent="Memuat pesanan...";
  const {data,error}=await db.from("orders").select("*").order("created_at",{ascending:false}).limit(100);
  if(error){a.textContent="Gagal memuat pesanan: "+error.message;return}
  if(!data?.length){a.textContent="Belum ada pesanan masuk.";return}
  a.innerHTML=data.map(o=>`<article class="order-card"><h3>${esc(o.order_code)} • Harga dikonfirmasi</h3><p><b>${esc(o.customer_name)}</b> — ${esc(o.phone)}</p><p>${esc(o.address)}</p><p>${esc((o.items||[]).map(i=>i.name).join(", "))}</p><select data-status="${o.id}">${["pending","confirmed","cooking","ready","completed","cancelled"].map(s=>`<option value="${s}" ${o.status===s?"selected":""}>${s}</option>`).join("")}</select></article>`).join("");
  a.querySelectorAll("[data-status]").forEach(s=>s.addEventListener("change",async()=>{const {error}=await db.from("orders").update({status:s.value}).eq("id",s.dataset.status);toast(error?"Gagal mengubah status":"Status pesanan diperbarui");}));
 }
 async function logout(){await db.auth.signOut();$("adminPanel").hidden=true;$("adminLogin").hidden=false;$("adminPassword").value=""}
 $("year").textContent=new Date().getFullYear();
 $("submitOrder").addEventListener("click",submitOrder);
 $("shareReceipt").addEventListener("click",()=>{if(lastReceipt)window.open("https://wa.me/?text="+encodeURIComponent(receiptText(lastReceipt)),"_blank","noopener")});
 $("closeReceipt").addEventListener("click",closeReceipt);$("doneReceipt").addEventListener("click",closeReceipt);
 $("openAdmin").addEventListener("click",()=>{$("adminModal").classList.add("open");$("adminModal").setAttribute("aria-hidden","false")});
 $("closeAdmin").addEventListener("click",()=>{$("adminModal").classList.remove("open");$("adminModal").setAttribute("aria-hidden","true")});
 $("adminModal").addEventListener("click",e=>{if(e.target===$("adminModal"))$("closeAdmin").click()});
 $("adminSignIn").addEventListener("click",adminLogin);$("adminSignOut").addEventListener("click",logout);
 loadCatalog();
})();