import React, { Component, useState, useEffect, useCallback } from 'react';
const UserDashboard = props => {
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPost, setSelectedPost] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [filterBy, setFilterBy] = useState('all');
  const [notifications, setNotifications] = useState([]);
  const [theme, setTheme] = useState('light');
  useEffect(() => {
    console.log('Component mounted - fetching initial data');
    fetchUserData();
    setupEventListeners();
    document.title = 'User Dashboard - Loading...';
  }, []);
  useEffect(() => {
    return () => {
      console.log('Component unmounting - cleaning up');
      removeEventListeners();
      if (fetchTimeout) {
        clearTimeout(fetchTimeout);
      }
    };
  }, []);
  const componentDidUpdate = (prevProps, prevState) => {
    // Update document title when user data changes
    if (prevState.user !== user && user) {
      document.title = `Dashboard - ${user.name}`;
    }

    // Refetch data if userId prop changes
    if (prevProps.userId !== props.userId) {
      fetchUserData();
    }

    // Log state changes for debugging
    if (prevState.loading !== loading) {
      console.log('Loading state changed:', loading);
    }
  };
  const fetchUserData = () => {
    // Simulate API call
    setLoading(true);
    setError(null);
    fetchTimeout = setTimeout(() => {
      try {
        const userData = {
          id: props.userId || 1,
          name: 'John Doe',
          email: 'john@example.com',
          avatar: '/avatar.jpg'
        };
        const postsData = [{
          id: 1,
          title: 'First Post',
          content: 'Hello World',
          date: '2024-01-01',
          category: 'tech'
        }, {
          id: 2,
          title: 'Second Post',
          content: 'React is awesome',
          date: '2024-01-02',
          category: 'react'
        }, {
          id: 3,
          title: 'Third Post',
          content: 'Learning hooks',
          date: '2024-01-03',
          category: 'learning'
        }];
        setUser(userData);
        setPosts(postsData);
        setLoading(false);
      } catch (error) {
        setError('Failed to fetch user data');
        setLoading(false);
      }
    }, 1000);
  };
  const setupEventListeners = () => {
    window.addEventListener('keydown', handleKeyPress);
    window.addEventListener('resize', handleResize);
  };
  const removeEventListeners = () => {
    window.removeEventListener('keydown', handleKeyPress);
    window.removeEventListener('resize', handleResize);
  };
  const handleKeyPress = useCallback(event => {
    if (event.key === 'Escape') {
      setShowModal(false);
      setSelectedPost(null);
    }
  }, []);
  const handleResize = useCallback(() => {
    console.log('Window resized:', window.innerWidth, window.innerHeight);
  }, []);
  const handlePostClick = useCallback(post => {
    setSelectedPost(post);
    setShowModal(true);
  }, []);
  const handleCloseModal = useCallback(() => {
    setShowModal(false);
    setSelectedPost(null);
  }, []);
  const handleSearch = event => {
    const searchTerm = event.target.value;
    setSearchTerm(searchTerm);
  };
  const handleSortChange = useCallback(sortBy => {
    setSortBy(sortBy);
  }, []);
  const handleFilterChange = useCallback(filterBy => {
    setFilterBy(filterBy);
  }, []);
  const handleThemeToggle = useCallback(() => {
    setState(prevState => ({
      theme: prevState.theme === 'light' ? 'dark' : 'light'
    }));
  }, []);
  const addNotification = useCallback((message, type = 'info') => {
    const notification = {
      id: Date.now(),
      message,
      type,
      timestamp: new Date().toISOString()
    };
    setState(prevState => ({
      notifications: [...prevState.notifications, notification]
    }));

    // Auto-remove notification after 3 seconds
    setTimeout(() => {
      removeNotification(notification.id);
    }, 3000);
  }, []);
  const removeNotification = useCallback(id => {
    setState(prevState => ({
      notifications: prevState.notifications.filter(n => n.id !== id)
    }));
  }, []);
  const getFilteredPosts = () => {
    let filtered = posts;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(post => post.title.toLowerCase().includes(searchTerm.toLowerCase()) || post.content.toLowerCase().includes(searchTerm.toLowerCase()));
    }

    // Apply category filter
    if (filterBy !== 'all') {
      filtered = filtered.filter(post => post.category === filterBy);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'date':
          return new Date(b.date) - new Date(a.date);
        case 'title':
          return a.title.localeCompare(b.title);
        default:
          return 0;
      }
    });
    return filtered;
  };
  const renderHeader = () => {
    const {
      user,
      theme
    } = state;
    return <header className={`header ${theme}`}>
        <div className="header-content">
          <h1>User Dashboard</h1>
          {user && <div className="user-info">
              <img src={user.avatar} alt={user.name} className="avatar" />
              <span>{user.name}</span>
            </div>}
          <button onClick={handleThemeToggle} className="theme-toggle">
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
        </div>
      </header>;
  };
  const renderSearchAndFilters = () => {
    return <div className="search-filters">
        <input type="text" placeholder="Search posts..." value={searchTerm} onChange={handleSearch} className="search-input" />
        <select value={sortBy} onChange={e => handleSortChange(e.target.value)} className="sort-select">
          <option value="date">Sort by Date</option>
          <option value="title">Sort by Title</option>
        </select>
        <select value={filterBy} onChange={e => handleFilterChange(e.target.value)} className="filter-select">
          <option value="all">All Categories</option>
          <option value="tech">Tech</option>
          <option value="react">React</option>
          <option value="learning">Learning</option>
        </select>
      </div>;
  };
  const renderPosts = () => {
    const filteredPosts = getFilteredPosts();
    if (filteredPosts.length === 0) {
      return <div className="no-posts">No posts found</div>;
    }
    return <div className="posts-grid">
        {filteredPosts.map(post => <div key={post.id} className="post-card" onClick={() => handlePostClick(post)}>
            <h3>{post.title}</h3>
            <p>{post.content}</p>
            <div className="post-meta">
              <span className="category">{post.category}</span>
              <span className="date">{post.date}</span>
            </div>
          </div>)}
      </div>;
  };
  const renderModal = () => {
    const {
      showModal,
      selectedPost
    } = state;
    if (!showModal || !selectedPost) return null;
    return <div className="modal-overlay" onClick={handleCloseModal}>
        <div className="modal-content" onClick={e => e.stopPropagation()}>
          <button className="close-button" onClick={handleCloseModal}>
            ×
          </button>
          <h2>{selectedPost.title}</h2>
          <p>{selectedPost.content}</p>
          <div className="modal-meta">
            <span>Category: {selectedPost.category}</span>
            <span>Date: {selectedPost.date}</span>
          </div>
        </div>
      </div>;
  };
  const renderNotifications = () => {
    const {
      notifications
    } = state;
    if (notifications.length === 0) return null;
    return <div className="notifications">
        {notifications.map(notification => <div key={notification.id} className={`notification ${notification.type}`} onClick={() => removeNotification(notification.id)}>
            {notification.message}
          </div>)}
      </div>;
  };
  return <div className={`dashboard ${theme}`}>
        {renderHeader()}
        <main className="main-content">
          {renderSearchAndFilters()}
          {renderPosts()}
        </main>
        {renderModal()}
        {renderNotifications()}
      </div>;
};
export default UserDashboard;