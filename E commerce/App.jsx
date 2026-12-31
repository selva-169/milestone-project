
import { useState, useEffect } from "react";
import { Routes, Route, Link, useParams } from "react-router-dom";

const API = "https://fakestoreapi.com";

// HOME PAGE
function Home({ addToCart }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      fetch(API + "/products").then(r => {
        if (!r.ok) throw Error();
        return r.json();
      }),
      fetch(API + "/products/categories").then(r => {
        if (!r.ok) throw Error();
        return r.json();
      })
    ])
      .then(([data, cats]) => {
        setProducts(data);
        setCategories(cats);
      })
      .catch(() => setError("Unable to load products. Please try again."))
      .finally(() => setLoading(false));
  }, []);

  let filtered = products.filter(p =>
    p.title.toLowerCase().includes(search.toLowerCase()) &&
    (category === "all" || p.category === category)
  );

  if (sort === "low") filtered.sort((a, b) => a.price - b.price);
  if (sort === "high") filtered.sort((a, b) => b.price - a.price);

  if (loading) return <h2 className="message">Loading products...</h2>;
  if (error) return <h2 className="message">{error}</h2>;

  return (
    <div className="container">
      <h1>Welcome to MegaMart</h1>
      <p>Shop your favourite products!</p>

      <div className="filters">
        <input
          placeholder="Search products..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        <select value={category}
          onChange={e => setCategory(e.target.value)}>
          <option value="all">All Categories</option>
          {categories.map(c => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select value={sort}
          onChange={e => setSort(e.target.value)}>
          <option value="">Sort Products</option>
          <option value="low">Price: Low to High</option>
          <option value="high">Price: High to Low</option>
        </select>
      </div>

      <div className="products">
        {filtered.length === 0 ? (
          <h3>No products found!</h3>
        ) : (
          filtered.map(p => (
            <div className="card" key={p.id}>
              <Link to={`/product/${p.id}`}>
                <img src={p.image} alt={p.title} />
                <h3>{p.title}</h3>
              </Link>

              <p className="price">${p.price.toFixed(2)}</p>
              <p>⭐ {p.rating.rate} ({p.rating.count})</p>

              <button onClick={() => addToCart(p)}>
                Add to Cart
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// PRODUCT DETAILS PAGE
function Details({ id, addToCart }) {
  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    fetch(`${API}/products/${id}`)
      .then(r => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(data => {
        if (!cancelled) setProduct(data);
      })
      .catch(() => {
        if (!cancelled) setError("Product not found!");
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (error) return <h2 className="message">{error}</h2>;
  if (!product) return <h2 className="message">Loading...</h2>;

  return (
    <div className="details">
      <img src={product.image} alt={product.title} />

      <div>
        <h2>{product.title}</h2>
        <h3>${product.price.toFixed(2)}</h3>
        <p>{product.description}</p>
        <p>Category: {product.category}</p>
        <p>Rating: ⭐ {product.rating.rate}</p>

        <button onClick={() => addToCart(product)}>
          Add to Cart
        </button>
      </div>
    </div>
  );
}

function DetailsRoute({ addToCart }) {
  const { id } = useParams();
  return <Details key={id} id={id} addToCart={addToCart} />;
}

// CART PAGE
function Cart({ cart, updateQuantity, removeItem }) {
  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity, 0
  );

  if (cart.length === 0) {
    return (
      <div className="message">
        <h2>Your cart is empty!</h2>
        <Link to="/">Continue Shopping</Link>
      </div>
    );
  }

  return (
    <div className="container">
      <h2>My Shopping Cart</h2>

      {cart.map(item => (
        <div className="cart-item" key={item.id}>
          <img src={item.image} alt={item.title} />

          <div>
            <h3>{item.title}</h3>
            <p>${item.price.toFixed(2)}</p>

            <button onClick={() => updateQuantity(item.id, -1)}>
              -
            </button>

            <span className="quantity">{item.quantity}</span>

            <button onClick={() => updateQuantity(item.id, 1)}>
              +
            </button>

            <button className="remove"
              onClick={() => removeItem(item.id)}>
              Remove
            </button>

            <p>
              Item Total: ${(item.price * item.quantity).toFixed(2)}
            </p>
          </div>
        </div>
      ))}

      <h2>Grand Total: ${total.toFixed(2)}</h2>
      <Link to="/">Continue Shopping</Link>
    </div>
  );
}

// 404 PAGE
function NotFound() {
  return (
    <div className="message">
      <h1>404 - Page Not Found</h1>
      <Link to="/">Go Home</Link>
    </div>
  );
}

// MAIN APPLICATION
export default function App() {
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("cart")) || [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  function addToCart(product) {
    setCart(old => {
      const found = old.find(item => item.id === product.id);

      if (found) {
        return old.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...old, { ...product, quantity: 1 }];
    });
  }

  function updateQuantity(id, change) {
    setCart(old =>
      old.map(item =>
        item.id === id
          ? { ...item, quantity: item.quantity + change }
          : item
      ).filter(item => item.quantity > 0)
    );
  }

  function removeItem(id) {
    setCart(old => old.filter(item => item.id !== id));
  }

  const count = cart.reduce(
    (sum, item) => sum + item.quantity, 0
  );

  return (
    <>
      <nav>
        <Link to="/" className="logo">MegaMart</Link>
        <Link to="/">Home</Link>
        <Link to="/cart">My Cart ({count})</Link>
      </nav>

      <Routes>
        <Route path="/" element={
          <Home addToCart={addToCart} />
        } />

        <Route path="/product/:id" element={
          <DetailsRoute addToCart={addToCart} />
        } />

        <Route path="/cart" element={
          <Cart
            cart={cart}
            updateQuantity={updateQuantity}
            removeItem={removeItem}
          />
        } />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
