# Backend gaps verified against the provided backend

The frontend was checked against the actual backend source, not only the route list.

## Category editing

The current backend has:

- `GET /categories`
- `GET /categories?status=deleted`
- `POST /categories`
- `DELETE /categories/:id`
- `PATCH /categories/:id/restore`

It does **not** have `PATCH /categories/:id`.

Therefore the admin frontend does not pretend that category editing works. Create, delete, list deleted categories, and restore are wired to real backend functionality.

If category editing is required later, add:

`PATCH /categories/:id`

with a body such as:

```json
{
  "name": "New name"
}
```

No fake/localStorage workaround is used.
