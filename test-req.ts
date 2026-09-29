import jwt from 'jsonwebtoken';
import axios from 'axios';
const token = jwt.sign({ id: '6a87f5aa2aecb81978769934', role: 'buyer' }, 'lP7aRwpW5J7OToUcsKcCJYttIjh3O0D6s72SRwqdc5n', { expiresIn: '1h' });
axios.get('http://localhost:5001/api/v1/requirements/me', { headers: { Authorization: 'Bearer ' + token } })
  .then(res => console.log(JSON.stringify(res.data, null, 2)))
  .catch(err => console.error(err.response?.data || err.message));
