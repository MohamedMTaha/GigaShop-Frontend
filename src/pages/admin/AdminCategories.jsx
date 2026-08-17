import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import Spinner from "../../components/Spinner";
import { useLanguage } from "../../context/LanguageContext";
import { unwrapList } from "../../lib/normalize";

export default function AdminCategories() {
  const { t } = useLanguage();
  const [categories, setCategories] = useState([]);
  const [deleted, setDeleted] = useState([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [activeRes, deletedRes] = await Promise.all([
        api.get("/categories", { requiresAuth: false }),
        api.get("/categories?status=deleted", { requiresAuth: false }),
      ]);
      setCategories(unwrapList(activeRes));
      setDeleted(unwrapList(deletedRes));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function create(e) {
    e.preventDefault();
    setError("");
    setMessage("");

    try {
      await api.post("/categories", { name: name.trim() });
      setName("");
      setMessage(t("تم إنشاء التصنيف"));
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id) {
    if (!window.confirm(t("حذف التصنيف؟"))) return;
    try {
      await api.delete(`/categories/${id}`);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function restore(id) {
    try {
      await api.patch(`/categories/${id}/restore`);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <Spinner />;

  return (
    <div className="page container">
      <h1 className="page-title">{t("إدارة التصنيفات")}</h1>
      {error && <div className="banner banner-error">{error}</div>}
      {message && <div className="banner banner-success">{message}</div>}

      <form className="card card-pad inline-form" onSubmit={create}>
        <div className="field">
          <label>{t("اسم التصنيف الجديد")}</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <button className="btn btn-primary">{t("إضافة التصنيف")}</button>
      </form>

      <div className="admin-two-col">
        <section>
          <h2>{t("All Categories")}</h2>
          <div className="admin-list">
            {categories.length === 0 && (
              <div className="empty-state compact">{t("لا توجد تصنيفات حاليًا")}</div>
            )}
            {categories.map((category) => (
              <div className="card admin-list-row" key={category.id}>
                <div>
                  <strong>{category.name}</strong>
                  <small>ID: {category.id}</small>
                </div>
                <button className="btn btn-danger btn-sm"
                  onClick={() => remove(category.id)}>
                  {t("حذف")}
                </button>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2>{t("Deleted Categories")}</h2>
          <div className="admin-list">
            {deleted.length === 0 && (
              <div className="empty-state compact">{t("لا توجد تصنيفات محذوفة أو الـBackend لا يوفرها عبر GET /categories?status=deleted.")}</div>
            )}
            {deleted.map((category) => (
              <div className="card admin-list-row" key={category.id}>
                <div>
                  <strong>{category.name}</strong>
                  <small>ID: {category.id}</small>
                </div>
                <button className="btn btn-outline btn-sm" onClick={() => restore(category.id)}>
                  {t("استرجاع")}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
