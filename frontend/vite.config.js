export default {
    server: {
      proxy: {
        '/project': 'https://192.168.1.95:5000',
        '/api': 'https://192.168.1.95:5000'
      }
    }
  };