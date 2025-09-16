import React, { Component } from 'react';

class UserDashboard extends Component {
  constructor(props) {
    super(props);
    this.state = {
      user: null,
      posts: [],
      loading: true,
      error: null,
      selectedPost: null,
      showModal: false,
      searchTerm: '',
      sortBy: 'date',
      filterBy: 'all',
      notifications: [],
      theme: 'light'
    };
    
    // Bind methods (alternative to arrow functions)
    this.fetchUserData = this.fetchUserData.bind(this);
    this.handleSearch = this.handleSearch.bind(this);
  }

  // Lifecycle Methods
  componentDidMount() {
    console.log('Component mounted - fetching initial data');
    this.fetchUserData();
    this.setupEventListeners();
    document.title = 'User Dashboard - Loading...';
  }

  componentDidUpdate(prevProps, prevState) {
    // Update document title when user data changes
    if (prevState.user !== this.state.user && this.state.user) {
      document.title = `Dashboard - ${this.state.user.name}`;
    }
    
    // Refetch data if userId prop changes
    if (prevProps.userId !== this.props.userId) {
      this.fetchUserData();
    }
    
    // Log state changes for debugging
    if (prevState.loading !== this.state.loading) {
      console.log('Loading state changed:', this.state.loading);
    }
  }

  componentWillUnmount() {
    console.log('Component unmounting - cleaning up');
    this.removeEventListeners();
    if (this.fetchTimeout) {
      clearTimeout(this.fetchTimeout);
    }
  }

  // Static method (will need special handling)
  static getDerivedStateFromProps(nextProps, prevState) {
    // Reset error state when userId changes
    if (nextProps.userId !== prevState.userId) {
      return {
        error: null,
        loading: true
      };
    }
    return null;
  }

  // Class methods
  fetchUserData() {
    this.setState({ loading: true, error: null });
    
    // Simulate API call
    this.fetchTimeout = setTimeout(() => {
      try {
        const userData = {
          id: this.props.userId || 1,
          name: 'John Doe',
          email: 'john@example.com',
          avatar: '/avatar.jpg'
        };
        
        const postsData = [
          { id: 1, title: 'First Post', content: 'Hello World', date: '2024-01-01', category: 'tech' },
          { id: 2, title: 'Second Post', content: 'React is awesome', date: '2024-01-02', category: 'react' },
          { id: 3, title: 'Third Post', content: 'Learning hooks', date: '2024-01-03', category: 'learning' }
        ];
        
        this.setState({
          user: userData,
          posts: postsData,
          loading: false
        });
      } catch (error) {
        this.setState({
          error: 'Failed to fetch user data',
          loading: false
        });
      }
    }, 1000);
  }

  setupEventListeners() {
    window.addEventListener('keydown', this.handleKeyPress);
    window.addEventListener('resize', this.handleResize);
  }

  removeEventListeners() {
    window.removeEventListener('keydown', this.handleKeyPress);
    window.removeEventListener('resize', this.handleResize);
  }

  // Arrow function class properties (will become useCallback)
  handleKeyPress = (event) => {
    if (event.key === 'Escape') {
      this.setState({ showModal: false, selectedPost: null });
    }
  };

  handleResize = () => {
    console.log('Window resized:', window.innerWidth, window.innerHeight);
  };

  handlePostClick = (post) => {
    this.setState({
      selectedPost: post,
      showModal: true
    });
  };

  handleCloseModal = () => {
    this.setState({
      showModal: false,
      selectedPost: null
    });
  };

  handleSearch(event) {
    const searchTerm = event.target.value;
    this.setState({ searchTerm });
  }

  handleSortChange = (sortBy) => {
    this.setState({ sortBy });
  };

  handleFilterChange = (filterBy) => {
    this.setState({ filterBy });
  };

  handleThemeToggle = () => {
    this.setState(prevState => ({
      theme: prevState.theme === 'light' ? 'dark' : 'light'
    }));
  };

  addNotification = (message, type = 'info') => {
    const notification = {
      id: Date.now(),
      message,
      type,
      timestamp: new Date().toISOString()
    };
    
    this.setState(prevState => ({
      notifications: [...prevState.notifications, notification]
    }));
    
    // Auto-remove notification after 3 seconds
    setTimeout(() => {
      this.removeNotification(notification.id);
    }, 3000);
  };

  removeNotification = (id) => {
    this.setState(prevState => ({
      notifications: prevState.notifications.filter(n => n.id !== id)
    }));
  };

  // Computed properties (will become useMemo)
  getFilteredPosts() {
    let filtered = this.state.posts;
    
    // Apply search filter
    if (this.state.searchTerm) {
      filtered = filtered.filter(post =>
        post.title.toLowerCase().includes(this.state.searchTerm.toLowerCase()) ||
        post.content.toLowerCase().includes(this.state.searchTerm.toLowerCase())
      );
    }
    
    // Apply category filter
    if (this.state.filterBy !== 'all') {
      filtered = filtered.filter(post => post.category === this.state.filterBy);
    }
    
    // Apply sorting
    filtered.sort((a, b) => {
      switch (this.state.sortBy) {
        case 'date':
          return new Date(b.date) - new Date(a.date);
        case 'title':
          return a.title.localeCompare(b.title);
        default:
          return 0;
      }
    });
    
    return filtered;
  }

  renderHeader() {
    const { user, theme } = this.state;
    
    return (
      <header className={`header ${theme}`}>
        <div className="header-content">
          <h1>User Dashboard</h1>
          {user && (
            <div className="user-info">
              <img src={user.avatar} alt={user.name} className="avatar" />
              <span>{user.name}</span>
            </div>
          )}
          <button onClick={this.handleThemeToggle} className="theme-toggle">
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
        </div>
      </header>
    );
  }

  renderSearchAndFilters() {
    return (
      <div className="search-filters">
        <input
          type="text"
          placeholder="Search posts..."
          value={this.state.searchTerm}
          onChange={this.handleSearch}
          className="search-input"
        />
        <select
          value={this.state.sortBy}
          onChange={(e) => this.handleSortChange(e.target.value)}
          className="sort-select"
        >
          <option value="date">Sort by Date</option>
          <option value="title">Sort by Title</option>
        </select>
        <select
          value={this.state.filterBy}
          onChange={(e) => this.handleFilterChange(e.target.value)}
          className="filter-select"
        >
          <option value="all">All Categories</option>
          <option value="tech">Tech</option>
          <option value="react">React</option>
          <option value="learning">Learning</option>
        </select>
      </div>
    );
  }

  renderPosts() {
    const filteredPosts = this.getFilteredPosts();
    
    if (filteredPosts.length === 0) {
      return <div className="no-posts">No posts found</div>;
    }
    
    return (
      <div className="posts-grid">
        {filteredPosts.map(post => (
          <div
            key={post.id}
            className="post-card"
            onClick={() => this.handlePostClick(post)}
          >
            <h3>{post.title}</h3>
            <p>{post.content}</p>
            <div className="post-meta">
              <span className="category">{post.category}</span>
              <span className="date">{post.date}</span>
            </div>
          </div>
        ))}
      </div>
    );
  }

  renderModal() {
    const { showModal, selectedPost } = this.state;
    
    if (!showModal || !selectedPost) return null;
    
    return (
      <div className="modal-overlay" onClick={this.handleCloseModal}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
          <button className="close-button" onClick={this.handleCloseModal}>
            ×
          </button>
          <h2>{selectedPost.title}</h2>
          <p>{selectedPost.content}</p>
          <div className="modal-meta">
            <span>Category: {selectedPost.category}</span>
            <span>Date: {selectedPost.date}</span>
          </div>
        </div>
      </div>
    );
  }

  renderNotifications() {
    const { notifications } = this.state;
    
    if (notifications.length === 0) return null;
    
    return (
      <div className="notifications">
        {notifications.map(notification => (
          <div
            key={notification.id}
            className={`notification ${notification.type}`}
            onClick={() => this.removeNotification(notification.id)}
          >
            {notification.message}
          </div>
        ))}
      </div>
    );
  }

  render() {
    const { loading, error, theme } = this.state;
    
    if (loading) {
      return (
        <div className={`dashboard ${theme}`}>
          <div className="loading">Loading user dashboard...</div>
        </div>
      );
    }
    
    if (error) {
      return (
        <div className={`dashboard ${theme}`}>
          <div className="error">
            <h2>Error</h2>
            <p>{error}</p>
            <button onClick={this.fetchUserData}>Retry</button>
          </div>
        </div>
      );
    }
    
    return (
      <div className={`dashboard ${theme}`}>
        {this.renderHeader()}
        <main className="main-content">
          {this.renderSearchAndFilters()}
          {this.renderPosts()}
        </main>
        {this.renderModal()}
        {this.renderNotifications()}
      </div>
    );
  }
}

export default UserDashboard;
