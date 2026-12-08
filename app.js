(() => {
  const $ = (id) => document.getElementById(id);
  const rupiah = (n) => new Intl.NumberFormat("id-ID", {style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(n)||0);
  const configReady = window.SUPABASE_URL && window.SUPABASE_ANON_KEY &&
    !window.SUPABASE_URL.includes("PASTE_") && !window.SUPABASE_ANON_KEY.includes("PASTE_");
  let db = null, menus = [], toppings = [], selectedMenu = null, selectedToppings = new Set(), currentSession = null;

  if (configReady && window.supabase) {
    db = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
  } else {
    showToast("Isi URL dan key Supabase di file config.js terlebih dahulu.");
  }

  function showToast(message) {
    const el = $("toast"); if (!el) return;
    el.textContent = message; el.classList.add("show");
    clearTimeout(showToast.timer); showToast.timer = setTimeout(()=>el.classList.remove("show"), 3500);
  }
  function safeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function renderMenus() {
    const grid = $("menuGrid");
    if (!menus.length) { grid.innerHTML = '<p class="empty">Menu belum tersedia. Silakan hubungi penjual.</p>'; return; }
    grid.innerHTML = menus.map(m => `<button class="menu-card ${selectedMenu?.id===m.id?"active":""}" data-menu="${m.id}">
      <span class="food-icon">🍜</span><span><h3>${safeText(m.name)}</h3><p>${safeText(m.description || "Pilihan seblak favorit")}</p><span class="price">${rupiah(m.price)}</span></span>
    </button>`).join("");
    grid.querySelectorAll("[data-menu]").forEach(btn => btn.addEventListener("click",()=>{
      selectedMenu = menus.find(m=>String(m.id)===btn.dataset.menu); renderMenus(); renderCart();
    }));
  }
  function renderToppings() {
    const grid = $("toppingGrid");
    if (!toppings.length) { grid.innerHTML = '<p class="empty">Topping belum tersedia.</p>'; return; }
    grid.innerHTML = toppings.map(t=>`<label class="topping"><input type="checkbox" data-topping="${t.id}" ${selectedToppings.has(String(t.id))?"checked":""}><span>${safeText(t.name)}</span><small>+${rupiah(t.price)}</small></label>`).join("");
    grid.querySelectorAll("[data-topping]").forEach(input=>input.addEventListener("change",()=>{
      input.checked ? selectedToppings.add(input.dataset.topping) : selectedToppings.delete(input.dataset.topping); renderCart();
    }));
  }
  function getSelectedToppings() { return toppings.filter(t=>selectedToppings.has(String(t.id))); }
  function renderCart() {
    const lines=[]; let total=0;
    if (selectedMenu) { lines.push({name:selectedMenu.name,price:Number(selectedMenu.price)}); total+=Number(selectedMenu.price); }
    getSelectedToppings().forEach(t=>{lines.push({name:t.name,price:Number(t.price)});total+=Number(t.price);});
    $("cartLines").innerHTML = lines.length ? lines.map(x=>`<div class="cart-line"><span>${safeText(x.name)}</span><span>${rupiah(x.price)}</span></div>`).join("") : '<p class="empty">Pilih menu dan topping terlebih dahulu.</p>';
    $("grandTotal").textContent=rupiah(total);
    $("submitOrder").disabled=!selectedMenu;
  }
  async function loadCatalog() {
    if (!db) { $("menuGrid").innerHTML='<p class="empty">Konfigurasi Supabase belum diisi.</p>'; $("toppingGrid").innerHTML=""; return; }
    const [m,t]=await Promise.all([
      db.from("menu_items").select("id,name,description,price,category").eq("is_available",true).order("id"),
      db.from("toppings").select("id,name,price").eq("is_available",true).order("id")
    ]);
    if(m.error) { $("menuGrid").innerHTML='<p class="empty">Gagal memuat menu. Periksa tabel dan kebijakan Supabase.</p>'; console.error(m.error); }
    else { menus=m.data||[]; selectedMenu=menus[0]||null; renderMenus(); }
    if(t.error) { $("toppingGrid").innerHTML='<p class="empty">Gagal memuat topping.</p>'; console.error(t.error); }
    else { toppings=t.data||[]; renderToppings(); }
    renderCart();
  }
  function makeOrderCode() { return "SPP-"+Date.now().toString().slice(-8); }
  async function submitOrder() {
    if (!db) return showToast("Supabase belum dikonfigurasi.");
    const name=$("customerName").value.trim(), phone=$("customerPhone").value.trim(), address=$("customerAddress").value.trim();
    if(!selectedMenu) return showToast("Pilih menu terlebih dahulu.");
    if(!name || !phone || !address) return showToast("Lengkapi nama, nomor WhatsApp, dan alamat.");
    const chosen=getSelectedToppings();
    const orderItems=[{id:selectedMenu.id,name:selectedMenu.name,price:Number(selectedMenu.price),qty:1},...chosen.map(t=>({id:t.id,name:t.name,price:Number(t.price),qty:1}))];
    const subtotal=orderItems.reduce((sum,x)=>sum+x.price*x.qty,0);
    const orderCode=makeOrderCode();
    const payload={order_code:orderCode,customer_name:name,phone,address,notes:$("orderNotes").value.trim(),spice_level:$("spiceLevel").value,items:orderItems,subtotal,total:subtotal,status:"pending"};
    $("submitOrder").disabled=true; $("submitOrder").textContent="Menyimpan pesanan...";
    const {error}=await db.from("orders").insert(payload);
    $("submitOrder").disabled=false; $("submitOrder").innerHTML='Pesan Sekarang via WhatsApp <span>↗</span>';
    if(error) { console.error(error); return showToast("Pesanan belum tersimpan. Periksa koneksi/database lalu coba lagi."); }
    const details=orderItems.map(x=>`- ${x.name}: ${rupiah(x.price)}`).join("\n");
    const message=`Halo Seblak Plenger Prasmanan, saya ingin memesan:\n\nKode: ${orderCode}\nNama: ${name}\nNo. WA: ${phone}\nAlamat: ${address}\nLevel pedas: ${$("spiceLevel").value}\n\n${details}\n\nTotal: ${rupiah(subtotal)}\nCatatan: ${$("orderNotes").value.trim()||"-"}\n\nMohon konfirmasi pesanan saya.`;
    showToast("Pesanan tersimpan. Membuka WhatsApp...");
    window.open(`https://wa.me/${window.STORE_WHATSAPP}?text=${encodeURIComponent(message)}`,"_blank","noopener");
  }
  async function adminLogin() {
    if(!db) return $("adminNotice").textContent="Konfigurasi Supabase belum diisi.";
    const email=$("adminEmail").value.trim(),password=$("adminPassword").value;
    const {data,error}=await db.auth.signInWithPassword({email,password});
    if(error) return $("adminNotice").textContent=error.message;
    currentSession=data.session;
    const profile=await db.from("profiles").select("role").eq("id",data.user.id).single();
    if(profile.error || profile.data?.role!=="admin") {
      await db.auth.signOut(); currentSession=null;
      return $("adminNotice").textContent="Akun ini belum diberi role admin pada tabel profiles.";
    }
    $("adminNotice").textContent="";
    $("adminLogin").hidden=true; $("adminPanel").hidden=false;
    await loadAdminOrders();
  }
  async function loadAdminOrders() {
    const area=$("adminOrders"); area.textContent="Memuat pesanan...";
    const {data,error}=await db.from("orders").select("*").order("created_at",{ascending:false}).limit(100);
    if(error) {area.textContent="Gagal memuat pesanan: "+error.message;return;}
    if(!data?.length){area.innerHTML='<p class="empty">Belum ada pesanan masuk.</p>';return;}
    area.innerHTML=data.map(o=>`<article class="order-card"><h3>${safeText(o.order_code||o.id)} • ${rupiah(o.total)}</h3><p><b>${safeText(o.customer_name)}</b> — ${safeText(o.phone||"-")}</p><p>${safeText(o.address||"-")}</p><p>Pedas: ${safeText(o.spice_level||"-")} | ${safeText((o.items||[]).map(i=>i.name).join(", "))}</p><select data-status="${o.id}">${["pending","confirmed","cooking","ready","completed","cancelled"].map(s=>`<option value="${s}" ${o.status===s?"selected":""}>${s}</option>`).join("")}</select></article>`).join("");
    area.querySelectorAll("[data-status]").forEach(sel=>sel.addEventListener("change",async()=>{
      const {error}=await db.from("orders").update({status:sel.value}).eq("id",sel.dataset.status);
      if(error) showToast("Gagal mengubah status: "+error.message); else showToast("Status pesanan diperbarui.");
    }));
  }
  async function adminLogout() {
    if(db) await db.auth.signOut();
    currentSession=null; $("adminPanel").hidden=true; $("adminLogin").hidden=false; $("adminPassword").value="";
  }
  $("submitOrder").addEventListener("click",submitOrder);
  $("year").textContent=new Date().getFullYear();
  $("openAdmin").addEventListener("click",()=>{$("adminModal").classList.add("open");$("adminModal").setAttribute("aria-hidden","false");});
  $("closeAdmin").addEventListener("click",()=>{$("adminModal").classList.remove("open");$("adminModal").setAttribute("aria-hidden","true");});
  $("adminModal").addEventListener("click",e=>{if(e.target===$("adminModal"))$("closeAdmin").click();});
  $("adminSignIn").addEventListener("click",adminLogin);
  $("adminSignOut").addEventListener("click",adminLogout);
  loadCatalog();
})();