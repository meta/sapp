/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 */

import React, {useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import '@ant-design/v5-patch-for-react-19';
import {Layout} from 'antd';
import './index.css';
import Issues from './Issues';
import Traces from './Traces';
import Runs from './Runs';
import * as serviceWorker from './serviceWorker';
import {Route, BrowserRouter as Router} from 'react-router-dom';
import {ApolloClient, HttpLink, InMemoryCache, gql} from '@apollo/client';
import {ApolloProvider, useQuery} from '@apollo/client/react';
import {FireFilled} from '@ant-design/icons';
import {Card, Modal, Typography} from 'antd';
import {LoadingOutlined} from '@ant-design/icons';

const {Header, Content, Footer} = Layout;
const {Text} = Typography;

let uri = '/graphql';
if (process.env.NODE_ENV === "development") {
  let port = process.env.REACT_APP_SAPP_SERVER_PORT ?? '13337';
  uri = `http://localhost:${port}/graphql`;
  console.log("Using local server at", uri);
}
const client = new ApolloClient({
  link: new HttpLink({uri}),
  cache: new InMemoryCache(),
  // Apollo 4 defaults to reporting loading again during refetch and pagination.
  defaultOptions: {
    watchQuery: {notifyOnNetworkStatusChange: false},
  },
});

const LatestRunQuery = gql`
  query Run {
    runs {
      edges {
        node {
          run_id
          date
        }
      }
    }
  }
`;

function IssuesForLatestRun(): React$Node {
  const {data, loading, error} = useQuery(LatestRunQuery);

  useEffect(() => {
    if (error) {
      Modal.error({title: 'Unable to load run data', content: error.toString()});
      return;
    }
    if (loading || !data) {
      return;
    }

    let run_id = -1;
    data.runs.edges.forEach(edge => {
      if (edge.node.run_id > run_id) {
        run_id = edge.node.run_id;
      }
    });
    if (run_id === -1) {
      Modal.error({
        title: 'Unable to load run data',
        content: 'No completed run found',
      });
      return;
    }
    window.location = `/run/${run_id}`;
  }, [data, loading, error]);

  if (loading) {
    return (
      <Card>
        <div style={{height: '12em', textAlign: 'center', paddingTop: '5em'}}>
          <Text type="secondary">
            <LoadingOutlined />
            <br />
            Loading latest run...
          </Text>
        </div>
      </Card>
    );
  }

  return null;
}

const routing = (
  <ApolloProvider client={client}>
    <Router>
      <Layout>
        <Header class="header">
          <div class="logo">
            <FireFilled style={{marginRight: '.2em'}} />
            SAPP
          </div>
        </Header>
        <Content>
          <div class="main">
            <Route exact path="/" component={IssuesForLatestRun} />
            <Route exact path="/runs/" component={Runs} />
            <Route exact path="/run/:run_id/" component={Issues} />
            <Route
              exact
              path="/run/:run_id/issue/:issue_instance_id"
              component={Traces}
            />
          </div>
        </Content>
        <Footer />
      </Layout>
    </Router>
  </ApolloProvider>
);

createRoot(document.getElementById('root')).render(routing);

serviceWorker.unregister();
